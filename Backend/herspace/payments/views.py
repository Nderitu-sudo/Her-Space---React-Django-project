
import base64
import json
import re
import requests
import logging

from datetime import datetime
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import permissions, status

from myapp.models import (
    Event,
    TicketBooking,
    Donation,
    DonationCampaign,
)

from .models import Payment
from .services import initiate_stk_push

logger = logging.getLogger(__name__)


def normalize_phone(phone):
    phone = re.sub(r"[\s+\-]", "", str(phone))

    if phone.startswith("0") and len(phone) == 10:
        phone = "254" + phone[1:]
    elif phone.startswith("7") and len(phone) == 9:
        phone = "254" + phone
    elif phone.startswith("1") and len(phone) == 9:
        phone = "254" + phone

    if not re.fullmatch(r"254[17]\d{8}", phone):
        return None

    return phone


def start_payment(payment):
    try:
        result = initiate_stk_push(
            phone_number=payment.phone_number,
            amount=payment.amount,
            account_reference=f"HS{payment.id}",
            transaction_desc="Her Space Payment",
        )

        if str(result.get("ResponseCode")) != "0":
            payment.status = "failed"
            payment.result_description = result.get(
                "ResponseDescription",
                "STK Push request failed."
            )
            payment.save()

            cancel_related_record(payment)

            return Response(
                {"detail": payment.result_description},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payment.merchant_request_id = result.get("MerchantRequestID")
        payment.checkout_request_id = result.get("CheckoutRequestID")
        payment.result_description = result.get("CustomerMessage", "")
        payment.save()

        return Response({
            "detail": "Payment request sent. Check your phone and enter your M-Pesa PIN.",
            "payment_id": payment.id,
            "checkout_request_id": payment.checkout_request_id,
            "status": payment.status,
        }, status=status.HTTP_202_ACCEPTED)

    except (
        requests.RequestException,
        ValueError,
        KeyError,
        TypeError,
    ) as exc:
        logger.exception(
            "STK Push failed for Payment ID %s: %s",
            payment.id,
            str(exc),
        )

        if isinstance(exc, requests.HTTPError) and exc.response is not None:
            logger.error(
                "Safaricom HTTP response: %s - %s",
                exc.response.status_code,
                exc.response.text[:1000],
            )

        return Response({
            "detail": "We couldn't confirm the STK Push response. Please don't retry immediately.",
            "payment_id": payment.id,
            "status": payment.status,
        }, status=status.HTTP_502_BAD_GATEWAY)


def cancel_related_record(payment):
    if payment.booking_id:
        payment.booking.status = "cancelled"
        payment.booking.save(update_fields=["status"])

    if payment.donation_id:
        payment.donation.status = "cancelled"
        payment.donation.save(update_fields=["status"])


class TicketPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        event_id = request.data.get("event_id")
        quantity = request.data.get("quantity", 1)
        phone = normalize_phone(request.data.get("phone_number", ""))

        try:
            quantity = int(quantity)
        except (TypeError, ValueError):
            return Response(
                {"detail": "Enter a valid ticket quantity."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not 1 <= quantity <= 10:
            return Response(
                {"detail": "Choose between 1 and 10 tickets."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not phone:
            return Response(
                {"detail": "Enter a valid Kenyan M-Pesa phone number."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():
            event = Event.objects.select_for_update().filter(
                pk=event_id,
                starts__gte=timezone.now(),
            ).first()

            if not event:
                return Response(
                    {"detail": "This event was not found or has already started."},
                    status=status.HTTP_404_NOT_FOUND,
                )

            if not event.is_internal:
                return Response(
                    {"detail": "Tickets for this event are sold by the organiser."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if event.ticket_price <= 0:
                return Response(
                    {"detail": "This event does not require ticket payment."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            left = event.tickets_left()
            if left is not None and quantity > left:
                return Response(
                    {"detail": f"Only {left} ticket(s) left."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            amount = event.ticket_price * quantity

            booking = TicketBooking.objects.create(
                user=request.user,
                event=event,
                quantity=quantity,
                amount=amount,
                status="pending",
            )

            payment = Payment.objects.create(
                booking=booking,
                phone_number=phone,
                amount=amount,
            )

        return start_payment(payment)


class DonationPaymentView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        amount = request.data.get("amount")
        phone = normalize_phone(request.data.get("phone_number", ""))

        try:
            amount = int(amount)
        except (TypeError, ValueError):
            return Response(
                {"detail": "Enter a valid donation amount."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not 10 <= amount <= 1_000_000:
            return Response(
                {"detail": "Enter an amount between 10 and 1,000,000."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not phone:
            return Response(
                {"detail": "Enter a valid Kenyan M-Pesa phone number."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        campaign = DonationCampaign.objects.filter(
            is_active=True
        ).order_by("created").first()

        if not campaign:
            return Response(
                {"detail": "There is currently no active donation campaign."},
                status=status.HTTP_404_NOT_FOUND,
            )

        is_anonymous = str(
            request.data.get("is_anonymous", False)
        ).lower() in ("true", "1", "yes")

        with transaction.atomic():
            donation = Donation.objects.create(
                user=request.user,
                campaign=campaign,
                event=None,
                amount=amount,
                is_anonymous=is_anonymous,
                status="pending",
            )

            payment = Payment.objects.create(
                donation=donation,
                phone_number=phone,
                amount=amount,
            )

        return start_payment(payment)


@csrf_exempt
def mpesa_callback(request):
    if request.method != "POST":
        return JsonResponse({"detail": "Method not allowed"}, status=405)

    try:
        data = json.loads(request.body)
        callback = data["Body"]["stkCallback"]

        checkout_id = callback.get("CheckoutRequestID")
        result_code = str(callback.get("ResultCode"))

        with transaction.atomic():
            payment = Payment.objects.select_for_update().filter(
                checkout_request_id=checkout_id
            ).first()

            if not payment:
                return JsonResponse({"ResultCode": 0, "ResultDesc": "Accepted"})

            # Ignore duplicate callbacks once a payment has been processed.
            if payment.status != "pending":
                return JsonResponse({"ResultCode": 0, "ResultDesc": "Accepted"})

            payment.callback_payload = data
            payment.result_code = result_code
            payment.result_description = callback.get("ResultDesc", "")

            if result_code == "0":
                metadata = {
                    item["Name"]: item.get("Value")
                    for item in callback.get(
                        "CallbackMetadata", {}
                    ).get("Item", [])
                }

                received_amount = metadata.get("Amount")
                receipt = metadata.get("MpesaReceiptNumber")

                if (
                    received_amount is None
                    or int(received_amount) != payment.amount
                    or not receipt
                ):
                    payment.status = "failed"
                    payment.result_description = (
                        "Payment details did not match the expected amount or receipt."
                    )
                    cancel_related_record(payment)
                else:
                    payment.status = "success"
                    payment.mpesa_receipt_number = str(receipt)

                    if payment.booking_id:
                        payment.booking.status = "confirmed"
                        payment.booking.save(update_fields=["status"])

                    if payment.donation_id:
                        payment.donation.status = "confirmed"
                        payment.donation.save(update_fields=["status"])
            else:
                payment.status = "failed"
                cancel_related_record(payment)

            payment.save()

        return JsonResponse({"ResultCode": 0, "ResultDesc": "Accepted"})

    except (ValueError, KeyError, TypeError):
        return JsonResponse(
            {"ResultCode": 1, "ResultDesc": "Invalid callback"},
            status=400,
        )
