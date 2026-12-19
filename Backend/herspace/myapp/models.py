

# Create your models here.
from django.db import models
from django.db.models import Sum
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.utils import timezone

class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    bio = models.TextField(blank=True, max_length=200)
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)
    is_public = models.BooleanField(default=True)

    def __str__(self):
        return self.user.username



class Post(models.Model):
    TOPICS = [
        ("general", "General"),
        ("menstrual", "Menstrual health"),
        ("hygiene", "Hygiene & wellbeing"),
        ("career", "Career"),
        ("education", "Education"),
        ("opinions", "Opinions"),
    ]
    author = models.ForeignKey(User, on_delete=models.CASCADE, related_name="posts")
    title = models.CharField(max_length=200)
    body = models.TextField()
    topic = models.CharField(max_length=20, choices=TOPICS, default='general')
    is_anonymous = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]

    def __str__(self):
        return self.title


class Comment(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(User, on_delete=models.CASCADE)
    body = models.TextField()
    is_anonymous = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created"]


class Reaction(models.Model):  # "me too"
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="reactions")

    class Meta:
        unique_together = ("user", "post")


class Report(models.Model):
    reporter = models.ForeignKey(User, on_delete=models.CASCADE)
    post = models.ForeignKey(Post, null=True, blank=True, on_delete=models.CASCADE)
    comment = models.ForeignKey(Comment, null=True, blank=True, on_delete=models.CASCADE)
    reason = models.TextField(blank=True)
    created = models.DateTimeField(auto_now_add=True)
    share = models.ForeignKey("Share", null=True, blank=True, on_delete=models.CASCADE)


class ContactMessage(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=100)
    message = models.TextField()
    created = models.DateTimeField(auto_now_add=True)

class Opportunity(models.Model):
    TYPES = [
        ("training", "Training"),
        ("scholarship", "Scholarship"),
        ("programme", "Programme"),
    ]
    title = models.CharField(max_length=200)
    organisation = models.CharField(max_length=200)
    type = models.CharField(max_length=20, choices=TYPES)
    description = models.TextField()
    cost = models.CharField(max_length=100, default="Check the organiser’s site")
    deadline = models.DateField()
    url = models.URLField()
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["deadline"]

    def __str__(self):
        return f"{self.title} ({self.organisation})"



class Share(models.Model):
    SHARE_TYPES = [
        ("photo", "Photo"),
        ("music", "Music"),
        ("podcast", "Podcast"),
        ("book", "Book"),
    ]

    CATEGORIES = [
        ("hair", "Hair"),
        ("nails", "Nails"),
        ("style", "Outfits"),
        ("books", "Books"),
        ("milestones", "Milestones"),
        ("hauls", "Hauls"),
        ("other", "Other"),
    ]

    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="shares"
    )

    # Type of content being shared
    share_type = models.CharField(
        max_length=10,
        choices=SHARE_TYPES,
        default="photo"
    )

    # Photo uploads (optional for music, podcasts and books)
    image = models.ImageField(
        upload_to="shares/",
        blank=True,
        null=True
    )

    # General description
    caption = models.CharField(max_length=150)

    # Additional information for music, podcasts and books
    title = models.CharField(max_length=200, blank=True)
    creator = models.CharField(max_length=150, blank=True)
    external_url = models.URLField(max_length=500, blank=True)

    alt_text = models.CharField(max_length=200, blank=True)

    category = models.CharField(
        max_length=20,
        choices=CATEGORIES,
        default="other"
    )

    is_anonymous = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]

    def __str__(self):
        return self.title or self.caption



class ShareLike(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)
    share = models.ForeignKey(Share, on_delete=models.CASCADE, related_name="likes")

    class Meta:
        unique_together = ("user", "share")

class CycleEntry(models.Model):
    """PRIVATE. One row per day a member logs. Never shown to anyone except its owner."""
    FLOWS = [("light", "Light"), ("medium", "Medium"), ("heavy", "Heavy")]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="cycle_entries")
    date = models.DateField()
    is_period = models.BooleanField(default=False)
    flow = models.CharField(max_length=10, choices=FLOWS, blank=True)
    mood = models.CharField(max_length=20, blank=True)
    symptoms = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ["date"]
        unique_together = ("user", "date")

class CycleSetting(models.Model):
    """PRIVATE. A member's usual cycle length, used until she has enough logged cycles."""
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="cycle_setting")
    usual_length = models.PositiveSmallIntegerField(null=True, blank=True)




class Event(models.Model):
    CATEGORIES = [
        ("herspace", "Her Space"),
        ("tech", "Tech"),
        ("concert", "Concerts"),
        ("forum", "Forums"),
    ]
    title = models.CharField(max_length=200)
    category = models.CharField(max_length=20, choices=CATEGORIES)
    description = models.TextField()
    starts = models.DateTimeField()
    venue = models.CharField(max_length=200, blank=True)
    # External events: people go to the organiser's site. Her Space events leave this blank.
    external_url = models.URLField(blank=True)
    # Her Space events only (KES, whole shillings). 0 = free.
    ticket_price = models.PositiveIntegerField(default=0)
    capacity = models.PositiveIntegerField(null=True, blank=True)
    donation_goal = models.PositiveIntegerField(null=True, blank=True)
    donation_purpose = models.CharField(max_length=200, blank=True)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["starts"]

    def __str__(self):
        return self.title

    @property
    def is_internal(self):
        return self.category == "herspace"

    def tickets_sold(self):
        return self.bookings.exclude(status="cancelled").aggregate(n=Sum("quantity"))["n"] or 0

    def tickets_left(self):
        if self.capacity is None:
            return None
        return max(self.capacity - self.tickets_sold(), 0)

    def raised(self):
        return self.donations.exclude(status="cancelled").aggregate(n=Sum("amount"))["n"] or 0


class TicketBooking(models.Model):
    STATUS = [("pending", "Pending"), ("confirmed", "Confirmed"), ("cancelled", "Cancelled")]
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="bookings")
    event = models.ForeignKey(Event, on_delete=models.CASCADE, related_name="bookings")
    quantity = models.PositiveSmallIntegerField(default=1)
    amount = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=10, choices=STATUS, default="pending")
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]


class DonationCampaign(models.Model):
    title = models.CharField(max_length=150, default="Pads for Her")
    description = models.TextField(
        default=(
            "Helping girls in junior and secondary schools access "
            "sanitary pads so they can stay comfortable, confident "
            "and in school."
        )
    )
    goal = models.PositiveIntegerField(default=100000)
    is_active = models.BooleanField(default=True)
    created = models.DateTimeField(auto_now_add=True)
    updated = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Donation campaign"
        verbose_name_plural = "Donation campaign"

    def __str__(self):
        return self.title

    def raised(self):
        return self.donations.filter(
            status="confirmed"
        ).aggregate(total=Sum("amount"))["total"] or 0


class Donation(models.Model):
    STATUS = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="donations"
    )

    # Existing event donations remain supported for historical records.
    event = models.ForeignKey(
        Event,
        on_delete=models.SET_NULL,
        related_name="donations",
        null=True,
        blank=True
    )

    # New donations belong to the central campaign.
    campaign = models.ForeignKey(
        DonationCampaign,
        on_delete=models.PROTECT,
        related_name="donations",
        null=True,
        blank=True
    )

    amount = models.PositiveIntegerField()
    is_anonymous = models.BooleanField(default=False)
    status = models.CharField(
        max_length=10,
        choices=STATUS,
        default="pending"
    )
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]

    def __str__(self):
        return f"Donation {self.pk} - KES {self.amount}"


LESSON_TOPICS = [
    ("health", "Health conditions"),
    ("body", "Your body"),
    ("wellbeing", "Mental wellbeing"),
    ("money", "Financial literacy"),
    ("safety", "Staying safe"),
    ("study", "Study skills"),
    ("career", "Career"),
]


class Lesson(models.Model):
    title = models.CharField(max_length=200)
    summary = models.CharField(max_length=250, help_text="One or two sentences shown on the card")
    body = models.TextField()
    key_points = models.TextField(blank=True, help_text="Key takeaways, one per line")
    topic = models.CharField(max_length=20, choices=LESSON_TOPICS)
    publish_date = models.DateField(default=timezone.localdate,
                                    help_text="Lesson appears on this date. Use a future date to schedule it.")
    source_name = models.CharField(max_length=150, blank=True, help_text="e.g. Ministry of Health")
    source_url = models.URLField(blank=True)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["-publish_date"]

    @property
    def takeaways(self):
        return [line.strip() for line in self.key_points.splitlines() if line.strip()]

    def __str__(self):
        return self.title

from django.core.exceptions import ValidationError


class AwarenessArticle(models.Model):
    """Written by moderators in the admin page. Members can't publish these."""
    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)                      # e.g. "endometriosis"
    summary = models.CharField(max_length=300)
    body = models.TextField(help_text="Plain text. Leave a blank line between paragraphs.")
    warning_signs = models.TextField(blank=True, help_text="One sign per line.")
    when_to_seek_help = models.TextField(blank=True, help_text="Plain text. Blank line between paragraphs.")
    sources = models.TextField(help_text="One per line, like:  World Health Organization | https://...")
    search_term = models.CharField(max_length=60, blank=True, help_text="Word used to find members’ stories, e.g. endometriosis")
    reviewed_by = models.CharField(max_length=200, blank=True, help_text="Name and role of the health professional who checked it")
    last_reviewed = models.DateField(null=True, blank=True)
    published = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["title"]

    def __str__(self):
        return self.title

    def clean(self):
        # A guide can't go live without its sources and a reviewer.
        if self.published and not (self.sources.strip() and self.reviewed_by.strip() and self.last_reviewed):
            raise ValidationError("To publish, add the sources, who reviewed it, and the date it was reviewed.")

    
class Report(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("reviewed", "Reviewed"),
        ("dismissed", "Dismissed"),
    ]

    reporter = models.ForeignKey(
        User,
        on_delete=models.CASCADE
    )
    post = models.ForeignKey(
        Post,
        null=True,
        blank=True,
        on_delete=models.CASCADE
    )
    comment = models.ForeignKey(
        Comment,
        null=True,
        blank=True,
        on_delete=models.CASCADE
    )
    share = models.ForeignKey(
        "Share",
        null=True,
        blank=True,
        on_delete=models.CASCADE
    )
    reason = models.TextField(blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )
    created = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Report #{self.pk} - {self.status}"
