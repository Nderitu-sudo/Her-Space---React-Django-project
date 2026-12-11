
import base64
import logging
from datetime import datetime
from zoneinfo import ZoneInfo

import requests
from django.conf import settings

logger = logging.getLogger(__name__)


def get_mpesa_base_url():
    if settings.MPESA_ENVIRONMENT == "production":
        return "https://api.safaricom.co.ke"

    return "https://sandbox.safaricom.co.ke"


def get_access_token():
    url = (
        f"{get_mpesa_base_url()}"
        "/oauth/v1/generate?grant_type=client_credentials"
    )

    response = requests.get(
        url,
        auth=(
            settings.MPESA_CONSUMER_KEY,
            settings.MPESA_CONSUMER_SECRET,
        ),
        timeout=(10, 30),
    )

    if not response.ok:
        logger.error(
            "M-Pesa token request failed: HTTP %s - %s",
            response.status_code,
            response.text[:1000],
        )

    response.raise_for_status()

    return response.json()["access_token"]


def initiate_stk_push(
    phone_number,
    amount,
    account_reference,
    transaction_desc,
):
    required_settings = [
        settings.MPESA_CONSUMER_KEY,
        settings.MPESA_CONSUMER_SECRET,
        settings.MPESA_SHORTCODE,
        settings.MPESA_PASSKEY,
        settings.MPESA_CALLBACK_URL,
    ]

    if not all(required_settings):
        raise ValueError("M-Pesa settings are incomplete.")

    # Safaricom expects the timestamp in East Africa Time.
    timestamp = datetime.now(
        ZoneInfo("Africa/Nairobi")
    ).strftime("%Y%m%d%H%M%S")

    password_string = (
        f"{settings.MPESA_SHORTCODE}"
        f"{settings.MPESA_PASSKEY}"
        f"{timestamp}"
    )

    password = base64.b64encode(
        password_string.encode("utf-8")
    ).decode("utf-8")

    token = get_access_token()

    url = (
        f"{get_mpesa_base_url()}"
        "/mpesa/stkpush/v1/processrequest"
    )

    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }

    payload = {
        "BusinessShortCode": settings.MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": int(amount),
        "PartyA": phone_number,
        "PartyB": settings.MPESA_SHORTCODE,
        "PhoneNumber": phone_number,
        "CallBackURL": settings.MPESA_CALLBACK_URL,
        "AccountReference": account_reference[:12],
        "TransactionDesc": transaction_desc[:13],
    }

    try:
        response = requests.post(
            url,
            json=payload,
            headers=headers,
            timeout=(10, 40),
        )

        if not response.ok:
            logger.error(
                "M-Pesa STK request rejected: HTTP %s - %s",
                response.status_code,
                response.text[:1500],
            )

        response.raise_for_status()

        result = response.json()

        logger.info(
            "M-Pesa STK response received. HTTP status: %s",
            response.status_code,
        )

        return result

    except requests.RequestException:
        logger.exception("M-Pesa STK network/request failure")
        raise

    except ValueError:
        logger.exception("M-Pesa returned an invalid JSON response")
        raise
