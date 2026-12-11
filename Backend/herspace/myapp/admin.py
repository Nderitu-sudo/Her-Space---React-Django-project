from django.contrib import admin
from .models import (Profile, Post, Comment, Reaction, Report,
                     ContactMessage, Opportunity, Share, Event, TicketBooking, Donation, AwarenessArticle, DonationCampaign)

for model in (Profile, Post, Comment, Reaction, ContactMessage):
    admin.site.register(model)


@admin.register(Opportunity)
class OpportunityAdmin(admin.ModelAdmin):
    list_display = ("title", "organisation", "type", "deadline")
    list_filter = ("type",)
    search_fields = ("title", "organisation")


@admin.register(Share)
class ShareAdmin(admin.ModelAdmin):
    list_display = ("caption", "category", "author", "is_anonymous", "created")
    list_filter = ("category", "is_anonymous")


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ("created", "reporter", "post", "comment", "share", "reason")
    list_filter = ("created",)

@admin.register(Event)
class EventAdmin(admin.ModelAdmin):
    list_display = ("title", "category", "starts", "ticket_price", "capacity", "donation_goal")
    list_filter = ("category",)
    search_fields = ("title", "venue")


@admin.action(description="Mark selected as confirmed")
def mark_confirmed(modeladmin, request, queryset):
    queryset.update(status="confirmed")


@admin.action(description="Mark selected as cancelled")
def mark_cancelled(modeladmin, request, queryset):
    queryset.update(status="cancelled")


@admin.register(TicketBooking)
class TicketBookingAdmin(admin.ModelAdmin):
    list_display = ("event", "user", "quantity", "amount", "status", "created")
    list_filter = ("status", "event")
    actions = [mark_confirmed, mark_cancelled]
    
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
    
@admin.register(AwarenessArticle)
class AwarenessArticleAdmin(admin.ModelAdmin):
    list_display = ("title", "published", "reviewed_by", "last_reviewed")
    list_filter = ("published",)
    prepopulated_fields = {"slug": ("title",)}