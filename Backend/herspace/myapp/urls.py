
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
)

router = DefaultRouter()
router.register("posts", PostViewSet, basename="post")
router.register("opportunities", OpportunityViewSet, basename="opportunity")
router.register("shares", ShareViewSet, basename="share")
router.register("cycle", CycleViewSet, basename="cycle")
router.register("events", EventViewSet, basename="event")
router.register("awareness", AwarenessViewSet, basename="awareness")

urlpatterns = [
    path("register/", RegisterView.as_view()),
    path("token/", LoginView.as_view()),
    path("token/refresh/", TokenRefreshView.as_view()),
    path("me/", MeView.as_view()),
    path("contact/", ContactView.as_view()),
    path("", include(router.urls)),
    path("search/", SearchView.as_view()),
    path("tickets/", MyTicketsView.as_view()),

    path(
        "donation-campaign/",
        DonationCampaignView.as_view(),
        name="donation-campaign"
    ),

    path("password-reset/", PasswordResetRequestView.as_view()),
    path("password-reset/confirm/", PasswordResetConfirmView.as_view()),
    path("members/<str:username>/", PublicProfileView.as_view()),
]
