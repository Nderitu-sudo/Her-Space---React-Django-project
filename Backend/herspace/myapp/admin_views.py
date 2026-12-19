
from django.contrib.auth import get_user_model
from django.db.models import Sum, Q

from rest_framework import serializers, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import (
    Event,
    Opportunity,
    TicketBooking,
    Donation,
    Lesson,
    AwarenessArticle,
    Report,
    Comment,
)

from payments.models import Payment


User = get_user_model()


# =========================================================
# EVENT SERIALIZER
# =========================================================

class AdminEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = Event
        fields = "__all__"


# =========================================================
# OPPORTUNITY SERIALIZER
# =========================================================

class AdminOpportunitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Opportunity
        fields = "__all__"


# =========================================================
# LESSON SERIALIZER
# =========================================================

class AdminLessonSerializer(serializers.ModelSerializer):
    class Meta:
        model = Lesson
        fields = "__all__"


# =========================================================
# AWARENESS ARTICLE SERIALIZER
# =========================================================

class AdminAwarenessArticleSerializer(serializers.ModelSerializer):
    class Meta:
        model = AwarenessArticle
        fields = "__all__"


# =========================================================
# BOOKING SERIALIZER
# =========================================================

class AdminBookingSerializer(serializers.ModelSerializer):
    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    event_title = serializers.CharField(
        source="event.title",
        read_only=True
    )

    class Meta:
        model = TicketBooking
        fields = "__all__"
        read_only_fields = [
            "user",
            "event",
            "quantity",
            "amount",
            "created",
        ]


# =========================================================
# DONATION SERIALIZER
# =========================================================

class AdminDonationSerializer(serializers.ModelSerializer):
    username = serializers.SerializerMethodField()

    class Meta:
        model = Donation
        fields = "__all__"

    def get_username(self, obj):
        if obj.user_id:
            return obj.user.username

        return "Anonymous"


# =========================================================
# PAYMENT SERIALIZER
# =========================================================

class AdminPaymentSerializer(serializers.ModelSerializer):
    username = serializers.SerializerMethodField()

    class Meta:
        model = Payment
        fields = "__all__"

    def get_username(self, obj):
        if (
            obj.booking_id
            and obj.booking
            and obj.booking.user
        ):
            return obj.booking.user.username

        if (
            obj.donation_id
            and obj.donation
            and obj.donation.user
        ):
            return obj.donation.user.username

        return "Anonymous"


# =========================================================
# MEMBER SERIALIZER
# =========================================================

class AdminMemberSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "email",
            "is_active",
            "is_staff",
            "is_superuser",
            "date_joined",
            "last_login",
        ]

        read_only_fields = [
            "id",
            "username",
            "is_staff",
            "is_superuser",
            "date_joined",
            "last_login",
        ]


# =========================================================
# REPORT SERIALIZER
# =========================================================

class AdminReportSerializer(serializers.ModelSerializer):
    reporter_username = serializers.CharField(
        source="reporter.username",
        read_only=True
    )

    class Meta:
        model = Report
        fields = "__all__"


# =========================================================
# COMMENT SERIALIZER
# =========================================================

class AdminCommentSerializer(serializers.ModelSerializer):
    author_username = serializers.CharField(
        source="author.username",
        read_only=True
    )

    class Meta:
        model = Comment
        fields = "__all__"


# =========================================================
# EVENT MANAGEMENT
# =========================================================

class AdminEventViewSet(viewsets.ModelViewSet):
    queryset = Event.objects.all().order_by("-starts")
    serializer_class = AdminEventSerializer
    permission_classes = [IsAdminUser]


# =========================================================
# OPPORTUNITY MANAGEMENT
# =========================================================

class AdminOpportunityViewSet(viewsets.ModelViewSet):
    queryset = Opportunity.objects.all().order_by("-created")
    serializer_class = AdminOpportunitySerializer
    permission_classes = [IsAdminUser]


# =========================================================
# LESSON MANAGEMENT
# =========================================================

class AdminLessonViewSet(viewsets.ModelViewSet):
    queryset = Lesson.objects.all().order_by("-publish_date")
    serializer_class = AdminLessonSerializer
    permission_classes = [IsAdminUser]


# =========================================================
# AWARENESS ARTICLE MANAGEMENT
# =========================================================

class AdminAwarenessArticleViewSet(viewsets.ModelViewSet):
    queryset = AwarenessArticle.objects.all().order_by("-created")
    serializer_class = AdminAwarenessArticleSerializer
    permission_classes = [IsAdminUser]


# =========================================================
# BOOKING MANAGEMENT
# =========================================================

class AdminBookingViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = TicketBooking.objects.select_related(
        "user",
        "event"
    ).all().order_by("-created")

    serializer_class = AdminBookingSerializer
    permission_classes = [IsAdminUser]

    @action(detail=True, methods=["post"])
    def confirm(self, request, pk=None):
        booking = self.get_object()

        if booking.status == "cancelled":
            return Response(
                {"error": "Cancelled bookings cannot be confirmed."},
                status=400
            )

        if booking.amount > 0:
            payment_exists = Payment.objects.filter(
                booking=booking,
                status="success",
                amount=booking.amount
            ).exists()

            if not payment_exists:
                return Response(
                    {
                        "error": (
                            "No successful matching payment was found. "
                            "The booking cannot be confirmed."
                        )
                    },
                    status=400
                )

        booking.status = "confirmed"
        booking.save(update_fields=["status"])

        return Response({
            "message": "Booking confirmed successfully."
        })


# =========================================================
# DONATION MANAGEMENT
# =========================================================

class AdminDonationViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Donation.objects.select_related(
        "user",
        "event",
        "campaign"
    ).all().order_by("-created")

    serializer_class = AdminDonationSerializer
    permission_classes = [IsAdminUser]


# =========================================================
# PAYMENT MANAGEMENT
# =========================================================

class AdminPaymentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Payment.objects.select_related(
        "booking__user",
        "donation__user"
    ).all().order_by("-created_at")

    serializer_class = AdminPaymentSerializer
    permission_classes = [IsAdminUser]


# =========================================================
# MEMBER MANAGEMENT
# =========================================================

class AdminMemberViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AdminMemberSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        queryset = User.objects.all().order_by("-date_joined")

        search = self.request.query_params.get("search")

        if search:
            queryset = queryset.filter(
                Q(username__icontains=search)
                | Q(first_name__icontains=search)
                | Q(last_name__icontains=search)
                | Q(email__icontains=search)
            )

        return queryset

    @action(detail=True, methods=["post"])
    def deactivate(self, request, pk=None):
        member = self.get_object()

        if member.pk == request.user.pk:
            return Response(
                {"error": "You cannot deactivate your own account."},
                status=400
            )

        if member.is_superuser:
            return Response(
                {"error": "A superuser account cannot be deactivated here."},
                status=400
            )

        member.is_active = False
        member.save(update_fields=["is_active"])

        return Response({
            "message": "Member deactivated."
        })

    @action(detail=True, methods=["post"])
    def reactivate(self, request, pk=None):
        member = self.get_object()

        member.is_active = True
        member.save(update_fields=["is_active"])

        return Response({
            "message": "Member reactivated."
        })

    @action(detail=True, methods=["post"])
    def grant_staff(self, request, pk=None):
        if not request.user.is_superuser:
            return Response(
                {"error": "Only a superuser can grant staff access."},
                status=403
            )

        member = self.get_object()

        if member.is_superuser:
            return Response(
                {"error": "This account is already a superuser."},
                status=400
            )

        member.is_staff = True
        member.save(update_fields=["is_staff"])

        return Response({
            "message": "Staff access granted."
        })

    @action(detail=True, methods=["post"])
    def revoke_staff(self, request, pk=None):
        if not request.user.is_superuser:
            return Response(
                {"error": "Only a superuser can revoke staff access."},
                status=403
            )

        member = self.get_object()

        if member.pk == request.user.pk:
            return Response(
                {"error": "You cannot revoke your own staff access."},
                status=400
            )

        if member.is_superuser:
            return Response(
                {"error": "Superuser access cannot be revoked here."},
                status=400
            )

        member.is_staff = False
        member.save(update_fields=["is_staff"])

        return Response({
            "message": "Staff access revoked."
        })


# =========================================================
# REPORT MANAGEMENT
# =========================================================

class AdminReportViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Report.objects.select_related(
        "reporter",
        "post",
        "comment",
        "share"
    ).all().order_by("-created")

    serializer_class = AdminReportSerializer
    permission_classes = [IsAdminUser]

    @action(detail=True, methods=["post"])
    def review(self, request, pk=None):
        report = self.get_object()

        report.status = "reviewed"
        report.save(update_fields=["status"])

        return Response({
            "message": "Report marked as reviewed."
        })

    @action(detail=True, methods=["post"])
    def dismiss(self, request, pk=None):
        report = self.get_object()

        report.status = "dismissed"
        report.save(update_fields=["status"])

        return Response({
            "message": "Report dismissed."
        })


# =========================================================
# COMMENT MODERATION
# =========================================================

class AdminCommentViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = Comment.objects.select_related(
        "author",
        "post"
    ).all().order_by("-created")

    serializer_class = AdminCommentSerializer
    permission_classes = [IsAdminUser]

    def destroy(self, request, *args, **kwargs):
        comment = self.get_object()
        comment.delete()

        return Response({
            "message": "Comment deleted successfully."
        })


# =========================================================
# ADMIN DASHBOARD STATISTICS
# =========================================================

class AdminDashboardView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):

        confirmed_donations = Donation.objects.filter(
            status="confirmed"
        )

        donation_total = confirmed_donations.aggregate(
            total=Sum("amount")
        )["total"] or 0

        data = {
            "total_users": User.objects.count(),

            "total_events": Event.objects.count(),

            "total_opportunities": Opportunity.objects.count(),

            "total_lessons": Lesson.objects.count(),

            "total_awareness_articles": AwarenessArticle.objects.count(),

            "total_bookings": TicketBooking.objects.count(),

            "confirmed_bookings": TicketBooking.objects.filter(
                status="confirmed"
            ).count(),

            "pending_bookings": TicketBooking.objects.filter(
                status="pending"
            ).count(),

            "total_donations": confirmed_donations.count(),

            "donation_amount": donation_total,

            "total_payments": Payment.objects.count(),

            "successful_payments": Payment.objects.filter(
                status="success"
            ).count(),

            "pending_payments": Payment.objects.filter(
                status="pending"
            ).count(),

            "failed_payments": Payment.objects.filter(
                status="failed"
            ).count(),

            "total_reports": Report.objects.count(),

            "pending_reports": Report.objects.filter(
                status="pending"
            ).count(),

            "total_comments": Comment.objects.count(),
        }

        return Response(data)


# =========================================================
# ADMIN AUTHENTICATION CHECK
# =========================================================

class AdminMeView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        return Response({
            "id": request.user.id,
            "username": request.user.username,
            "email": request.user.email,
            "is_staff": request.user.is_staff,
            "is_superuser": request.user.is_superuser,
        })
