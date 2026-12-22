
from django.contrib import admin

from .models import (
    Profile,
    Post,
    Comment,
    Reaction,
    Report,
    ContactMessage,
    Opportunity,
    Share,
    Event,
    TicketBooking,
    Donation,
    AwarenessArticle,
    DonationCampaign,
    UserIntelligenceProfile,
    IntelligenceEmbedding,
    RecommendationFeedback,
)


# --------------------------------------------------
# Basic registrations
# --------------------------------------------------

for model in (
    Profile,
    Post,
    Comment,
    Reaction,
    ContactMessage,
):
    admin.site.register(model)


# --------------------------------------------------
# Opportunities
# --------------------------------------------------

@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ("title", "organisation", "type", "deadline")
    list_filter = ("type",)
    search_fields = ("title", "organisation")


# --------------------------------------------------
# Community shares
# --------------------------------------------------

@admin.register(Share)
class ShareAdmin(admin.ModelAdmin):
    list_display = (
        "caption",
        "category",
        "author",
        "is_anonymous",
        "created",
    )
    list_filter = ("category", "is_anonymous")


# --------------------------------------------------
# Reports
# --------------------------------------------------

@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = (
        "created",
        "reporter",
        "post",
        "comment",
        "share",
        "reason",
    )
    list_filter = ("created",)


# --------------------------------------------------
# Events
# --------------------------------------------------

@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "category",
        "starts",
        "ticket_price",
        "capacity",
        "donation_goal",
    )
    list_filter = ("category",)
    search_fields = ("title", "venue")


# --------------------------------------------------
# Booking and donation actions
# --------------------------------------------------

@admin.action(description="Mark selected as confirmed")
def mark_confirmed(modeladmin, request, queryset):
    queryset.update(status="confirmed")


@admin.action(description="Mark selected as cancelled")
def mark_cancelled(modeladmin, request, queryset):
    queryset.update(status="cancelled")


# --------------------------------------------------
# Ticket bookings
# --------------------------------------------------

@admin.register(TicketBooking)
class TicketBookingAdmin(admin.ModelAdmin):
    list_display = (
        "event",
        "user",
        "quantity",
        "amount",
        "status",
        "created",
    )
    list_filter = ("status", "event")
    actions = [mark_confirmed, mark_cancelled]


# --------------------------------------------------
# Donation campaigns
# --------------------------------------------------

@admin.register(DonationCampaign)
class DonationCampaignAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "goal",
        "is_active",
        "created",
    )
    list_filter = ("is_active",)
    search_fields = ("title",)
    readonly_fields = ("created", "updated")

    def has_add_permission(self, request):
        # Only one campaign should exist.
        return not DonationCampaign.objects.exists()


# --------------------------------------------------
# Donations
# --------------------------------------------------

@admin.register(Donation)
class DonationAdmin(admin.ModelAdmin):
    list_display = (
        "campaign",
        "event",
        "user",
        "amount",
        "is_anonymous",
        "status",
        "created",
    )
    list_filter = ("status", "campaign", "event")
    search_fields = ("user__username",)
    actions = [mark_confirmed, mark_cancelled]
    readonly_fields = ("created",)


# --------------------------------------------------
# Awareness articles
# --------------------------------------------------

@admin.register(AwarenessArticle)
class AwarenessArticleAdmin(admin.ModelAdmin):
    list_display = (
        "title",
        "published",
        "reviewed_by",
        "last_reviewed",
    )
    list_filter = ("published",)
    prepopulated_fields = {"slug": ("title",)}


# --------------------------------------------------
# HER SPACE INTELLIGENCE
# --------------------------------------------------

@admin.register(UserIntelligenceProfile)
class UserIntelligenceProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "education_level",
        "field_of_study",
        "activity_personalization",
        "allow_ai_post_processing",
        "updated_at",
    )

    list_filter = (
        "education_level",
        "activity_personalization",
        "allow_ai_post_processing",
    )

    search_fields = (
        "user__username",
        "user__email",
        "field_of_study",
    )

    readonly_fields = ("updated_at",)


@admin.register(IntelligenceEmbedding)
class IntelligenceEmbeddingAdmin(admin.ModelAdmin):
    list_display = (
        "content_type",
        "object_id",
        "status",
        "indexed_at",
        "updated_at",
    )

    list_filter = (
        "content_type",
        "status",
    )

    search_fields = (
        "object_id",
        "last_error",
    )

    readonly_fields = (
        "content_hash",
        "embedding",
        "last_error",
        "indexed_at",
        "created_at",
        "updated_at",
    )


@admin.register(RecommendationFeedback)
class RecommendationFeedbackAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "content_type",
        "object_id",
        "feedback",
        "updated_at",
    )

    list_filter = (
        "content_type",
        "feedback",
    )

    search_fields = (
        "user__username",
        "user__email",
        "object_id",
    )

    readonly_fields = (
        "created_at",
        "updated_at",
    )
