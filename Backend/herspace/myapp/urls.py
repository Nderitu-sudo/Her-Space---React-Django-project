
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    RegisterView,
    LoginView,
    MeView,
    PostViewSet,
    ContactView,
    OpportunityViewSet,
    ShareViewSet,
    SearchView,
    CycleViewSet,
    EventViewSet,
    MyTicketsView,
    PasswordResetRequestView,
    PasswordResetConfirmView,
    PublicProfileView,
    AwarenessViewSet,
    DonationCampaignView,
    UserIntelligenceProfileView,
    OpportunityRecommendationsView,
    RecommendationFeedbackView,
    VerifyEmailView,
    ResendOTPView,
    VerifyLoginOTPView,
    ResendLoginOTPView,
)

from .admin_views import (
    AdminDashboardView,
    AdminEventViewSet,
    AdminOpportunityViewSet,
    AdminBookingViewSet,
    AdminDonationViewSet,
    AdminPaymentViewSet,
    AdminMeView,
    AdminLessonViewSet,
    AdminAwarenessArticleViewSet,
    AdminMemberViewSet,
    AdminReportViewSet,
    AdminCommentViewSet,
)

router = DefaultRouter()

# Public/member endpoints
router.register("posts", PostViewSet, basename="post")
router.register("opportunities", OpportunityViewSet, basename="opportunity")
router.register("shares", ShareViewSet, basename="share")
router.register("cycle", CycleViewSet, basename="cycle")
router.register("events", EventViewSet, basename="event")
router.register("awareness", AwarenessViewSet, basename="awareness")

# Admin endpoints
router.register("admin/events", AdminEventViewSet, basename="admin-events")
router.register("admin/opportunities", AdminOpportunityViewSet, basename="admin-opportunities")
router.register("admin/bookings", AdminBookingViewSet, basename="admin-bookings")
router.register("admin/donations", AdminDonationViewSet, basename="admin-donations")
router.register("admin/payments", AdminPaymentViewSet, basename="admin-payments")
router.register("admin/lessons", AdminLessonViewSet, basename="admin-lessons")
router.register("admin/awareness-articles", AdminAwarenessArticleViewSet, basename="admin-awareness-articles")
router.register("admin/members", AdminMemberViewSet, basename="admin-members")
router.register("admin/reports", AdminReportViewSet, basename="admin-reports")
router.register("admin/comments", AdminCommentViewSet, basename="admin-comments")

urlpatterns = [
    # Registration and authentication
    path("register/", RegisterView.as_view()),
    path("verify-email/", VerifyEmailView.as_view(), name="verify-email"),
    path("resend-otp/", ResendOTPView.as_view(), name="resend-otp"),
    path("token/", LoginView.as_view()),
    path("token/refresh/", TokenRefreshView.as_view()),

    # Member endpoints
    path("me/", MeView.as_view()),
    path("contact/", ContactView.as_view()),
    path("", include(router.urls)),
    path("search/", SearchView.as_view()),
    path("tickets/", MyTicketsView.as_view()),
    path(
        "donation-campaign/",
        DonationCampaignView.as_view(),
        name="donation-campaign",
    ),

    # Password reset
    path("password-reset/", PasswordResetRequestView.as_view()),
    path("password-reset/confirm/", PasswordResetConfirmView.as_view()),

    # Public profiles
    path("members/<str:username>/", PublicProfileView.as_view()),

    # Intelligence
    path(
        "intelligence/profile/",
        UserIntelligenceProfileView.as_view(),
        name="intelligence-profile",
    ),
    path(
        "intelligence/recommendations/",
        OpportunityRecommendationsView.as_view(),
        name="intelligence-recommendations",
    ),
    path(
        "intelligence/feedback/",
        RecommendationFeedbackView.as_view(),
        name="intelligence-feedback",
    ),

        path(
        "verify-login-otp/",
        VerifyLoginOTPView.as_view(),
        name="verify-login-otp",
    ),
    path(
        "resend-login-otp/",
        ResendLoginOTPView.as_view(),
        name="resend-login-otp",
    ),

    # Admin
    path("admin/me/", AdminMeView.as_view(), name="admin-me"),
    path("admin/dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
]
