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
    path("register/", RegisterView.as_view()),
    path("token/", LoginView.as_view()),
    path("token/refresh/", TokenRefreshView.as_view()),
    path("me/", MeView.as_view()),
    path("contact/", ContactView.as_view()),
    path("", include(router.urls)),
    path("search/", SearchView.as_view()),
    path("tickets/", MyTicketsView.as_view()),
    path("donation-campaign/", DonationCampaignView.as_view(), name="donation-campaign"),
    path("password-reset/", PasswordResetRequestView.as_view()),
    path("password-reset/confirm/", PasswordResetConfirmView.as_view()),
    path("members/<str:username>/", PublicProfileView.as_view()),
    path("intelligence/profile/", UserIntelligenceProfileView.as_view(), name="intelligence-profile"),
    path("intelligence/recommendations/", OpportunityRecommendationsView.as_view(), name="intelligence-recommendations"),
    path("admin/me/", AdminMeView.as_view(), name="admin-me"),
    path("admin/dashboard/", AdminDashboardView.as_view(), name="admin-dashboard"),
    path(
    "intelligence/feedback/",
    RecommendationFeedbackView.as_view(),
    name="intelligence-feedback",
),
]
