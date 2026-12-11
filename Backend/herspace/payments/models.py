

from django.db import models
from django.db.models import Q
from myapp.models import TicketBooking, Donation


class Payment(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("success", "Successful"),
        ("failed", "Failed"),
    ]

    booking = models.ForeignKey(
        TicketBooking,
        on_delete=models.PROTECT,
        related_name="payments",
        null=True,
        blank=True,
    )

    donation = models.ForeignKey(
        Donation,
        on_delete=models.PROTECT,
        related_name="payments",
        null=True,
        blank=True,
    )

    phone_number = models.CharField(max_length=20)
    amount = models.PositiveIntegerField()

    merchant_request_id = models.CharField(
        max_length=100,
        blank=True,
        null=True,
    )

    checkout_request_id = models.CharField(
        max_length=100,
        unique=True,
        blank=True,
        null=True,
    )

    mpesa_receipt_number = models.CharField(
        max_length=50,
        blank=True,
        null=True,
    )

    status = models.CharField(
        max_length=10,
        choices=STATUS_CHOICES,
        default="pending",
    )

    result_code = models.CharField(max_length=20, blank=True)
    result_description = models.TextField(blank=True)
    callback_payload = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=(
                    Q(booking__isnull=False, donation__isnull=True)
                    | Q(booking__isnull=True, donation__isnull=False)
                ),
                name="payment_has_exactly_one_target",
            )
        ]

    def __str__(self):
        return f"Payment {self.pk} - {self.status}"
