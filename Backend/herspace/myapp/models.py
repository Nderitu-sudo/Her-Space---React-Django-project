
from django.db import models
from django.db.models import Sum
from django.contrib.auth.models import User
from django.core.exceptions import ValidationError
from django.utils import timezone
from django.db.models.signals import post_delete
from django.dispatch import receiver


class Profile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE)
    bio = models.TextField(blank=True, max_length=200)
    avatar = models.ImageField(upload_to="avatars/", blank=True, null=True)
    is_public = models.BooleanField(default=True)

    def __str__(self):
        return self.user.username


# =========================================================
# HER SPACE INTELLIGENCE
# =========================================================

class UserIntelligenceProfile(models.Model):
    EDUCATION_LEVELS = [
        ("high_school", "High school"),
        ("university", "University"),
        ("graduate", "Recent graduate"),
        ("professional", "Working professional"),
        ("other", "Other"),
    ]

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="intelligence_profile",
    )

    education_level = models.CharField(
        max_length=20,
        choices=EDUCATION_LEVELS,
        blank=True,
    )

    field_of_study = models.CharField(max_length=150, blank=True)

    interests = models.JSONField(default=list, blank=True)
    skills = models.JSONField(default=list, blank=True)
    career_goals = models.JSONField(default=list, blank=True)
    preferred_opportunity_types = models.JSONField(
        default=list,
        blank=True,
    )

    preferred_location = models.CharField(max_length=150, blank=True)

    open_to_remote = models.BooleanField(default=True)

    # Retained temporarily for compatibility with existing frontend code.
    activity_personalization = models.BooleanField(default=False)

    # Consent for sending profile information to an external AI service
    # to improve opportunity and event matching.
    # OFF by default.
    allow_ai_matching = models.BooleanField(
        default=False,
        help_text=(
            "Allows the member's interests, skills, goals, field of study "
            "and preferred location to be sent to an external AI service "
            "for semantic recommendation matching."
        ),
    )

    # Separate consent for processing eligible non-anonymous posts.
    # OFF by default.
    allow_ai_post_processing = models.BooleanField(
        default=False,
        help_text=(
            "Allows eligible community posts written by this member "
            "to be processed by the external AI recommendation service."
        ),
    )

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Intelligence Profile - {self.user.username}"


class IntelligenceEmbedding(models.Model):
    CONTENT_TYPES = [
        ("opportunity", "Opportunity"),
        ("event", "Event"),
        ("post", "Community Post"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("indexed", "Indexed"),
        ("failed", "Failed"),
        ("skipped", "Skipped"),
    ]

    content_type = models.CharField(
        max_length=20,
        choices=CONTENT_TYPES,
    )

    object_id = models.PositiveBigIntegerField()

    content_hash = models.CharField(
        max_length=64,
        blank=True,
        default="",
    )

    embedding = models.JSONField(
        null=True,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
    )

    last_error = models.TextField(blank=True, default="")

    indexed_at = models.DateTimeField(
        null=True,
        blank=True,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["content_type", "object_id"],
                name="unique_intelligence_content_embedding",
            )
        ]

        indexes = [
            models.Index(
                fields=["content_type", "status"],
                name="intel_type_status_idx",
            )
        ]

        ordering = ["-updated_at"]

    def __str__(self):
        return (
            f"{self.content_type} #{self.object_id} "
            f"({self.status})"
        )


class RecommendationFeedback(models.Model):
    CONTENT_TYPES = [
        ("opportunity", "Opportunity"),
        ("event", "Event"),
        ("post", "Community Post"),
    ]

    FEEDBACK_CHOICES = [
        ("relevant", "Relevant"),
        ("not_interested", "Not Interested"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="recommendation_feedback",
    )

    content_type = models.CharField(
        max_length=20,
        choices=CONTENT_TYPES,
    )

    object_id = models.PositiveBigIntegerField()

    feedback = models.CharField(
        max_length=20,
        choices=FEEDBACK_CHOICES,
    )

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["user", "content_type", "object_id"],
                name="unique_user_recommendation_feedback",
            )
        ]

        ordering = ["-updated_at"]

    def __str__(self):
        return (
            f"{self.user.username}: {self.feedback} - "
            f"{self.content_type} #{self.object_id}"
        )


# =========================================================
# COMMUNITY POSTS
# =========================================================

class Post(models.Model):
    TOPICS = [
        ("general", "General"),
        ("menstrual", "Menstrual health"),
        ("hygiene", "Hygiene & wellbeing"),
        ("career", "Career"),
        ("education", "Education"),
        ("opinions", "Opinions"),
    ]

    author = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="posts",
    )

    title = models.CharField(max_length=200)
    body = models.TextField()

    topic = models.CharField(
        max_length=20,
        choices=TOPICS,
        default="general",
    )

    is_anonymous = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]

    def __str__(self):
        return self.title


class Comment(models.Model):
    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="comments",
    )

    author = models.ForeignKey(User, on_delete=models.CASCADE)
    body = models.TextField()
    is_anonymous = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created"]


class Reaction(models.Model):
    # "Me too" reaction.
    user = models.ForeignKey(User, on_delete=models.CASCADE)

    post = models.ForeignKey(
        Post,
        on_delete=models.CASCADE,
        related_name="reactions",
    )

    class Meta:
        unique_together = ("user", "post")


# =========================================================
# REPORTS AND CONTACT
# =========================================================

class Report(models.Model):
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("reviewed", "Reviewed"),
        ("dismissed", "Dismissed"),
    ]

    reporter = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
    )

    post = models.ForeignKey(
        Post,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
    )

    comment = models.ForeignKey(
        Comment,
        null=True,
        blank=True,
        on_delete=models.CASCADE,
    )

    share = models.ForeignKey(
        "Share",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
    )

    reason = models.TextField(blank=True)

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
    )

    created = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Report #{self.pk} - {self.status}"


class ContactMessage(models.Model):
    name = models.CharField(max_length=100)
    email = models.EmailField()
    subject = models.CharField(max_length=100)
    message = models.TextField()
    created = models.DateTimeField(auto_now_add=True)


# =========================================================
# OPPORTUNITIES
# =========================================================

class Opportunity(models.Model):
    TYPES = [
        ("training", "Training"),
        ("scholarship", "Scholarship"),
        ("programme", "Programme"),
    ]

    title = models.CharField(max_length=200)
    organisation = models.CharField(max_length=200)

    type = models.CharField(
        max_length=20,
        choices=TYPES,
    )

    description = models.TextField()

    cost = models.CharField(
        max_length=100,
        default="Check the organiser’s site",
    )

    deadline = models.DateField()
    url = models.URLField()
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["deadline"]

    def __str__(self):
        return f"{self.title} ({self.organisation})"


# =========================================================
# COMMUNITY SHARES
# =========================================================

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
        related_name="shares",
    )

    share_type = models.CharField(
        max_length=10,
        choices=SHARE_TYPES,
        default="photo",
    )

    image = models.ImageField(
        upload_to="shares/",
        blank=True,
        null=True,
    )

    caption = models.CharField(max_length=150)

    title = models.CharField(max_length=200, blank=True)
    creator = models.CharField(max_length=150, blank=True)

    external_url = models.URLField(
        max_length=500,
        blank=True,
    )

    alt_text = models.CharField(max_length=200, blank=True)

    category = models.CharField(
        max_length=20,
        choices=CATEGORIES,
        default="other",
    )

    is_anonymous = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]

    def __str__(self):
        return self.title or self.caption


class ShareLike(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE)

    share = models.ForeignKey(
        Share,
        on_delete=models.CASCADE,
        related_name="likes",
    )

    class Meta:
        unique_together = ("user", "share")


# =========================================================
# PRIVATE CYCLE TRACKING
# =========================================================

class CycleEntry(models.Model):
    """
    PRIVATE.
    One row per day a member logs.
    Never shown to anyone except its owner.
    """

    FLOWS = [
        ("light", "Light"),
        ("medium", "Medium"),
        ("heavy", "Heavy"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="cycle_entries",
    )

    date = models.DateField()
    is_period = models.BooleanField(default=False)

    flow = models.CharField(
        max_length=10,
        choices=FLOWS,
        blank=True,
    )

    mood = models.CharField(max_length=20, blank=True)
    symptoms = models.CharField(max_length=200, blank=True)

    class Meta:
        ordering = ["date"]
        unique_together = ("user", "date")


class CycleSetting(models.Model):
    """
    PRIVATE.
    A member's usual cycle length, used until she has
    enough logged cycles.
    """

    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="cycle_setting",
    )

    usual_length = models.PositiveSmallIntegerField(
        null=True,
        blank=True,
    )


# =========================================================
# EVENTS
# =========================================================

class Event(models.Model):
    CATEGORIES = [
        ("herspace", "Her Space"),
        ("tech", "Tech"),
        ("concert", "Concerts"),
        ("forum", "Forums"),
    ]

    title = models.CharField(max_length=200)

    category = models.CharField(
        max_length=20,
        choices=CATEGORIES,
    )

    description = models.TextField()
    starts = models.DateTimeField()
    venue = models.CharField(max_length=200, blank=True)

    external_url = models.URLField(blank=True)

    ticket_price = models.PositiveIntegerField(default=0)
    capacity = models.PositiveIntegerField(null=True, blank=True)

    donation_goal = models.PositiveIntegerField(
        null=True,
        blank=True,
    )

    donation_purpose = models.CharField(
        max_length=200,
        blank=True,
    )

    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["starts"]

    def __str__(self):
        return self.title

    @property
    def is_internal(self):
        return self.category == "herspace"

    def tickets_sold(self):
        return (
            self.bookings.exclude(status="cancelled")
            .aggregate(n=Sum("quantity"))["n"] or 0
        )

    def tickets_left(self):
        if self.capacity is None:
            return None

        return max(self.capacity - self.tickets_sold(), 0)

    def raised(self):
        return (
            self.donations.exclude(status="cancelled")
            .aggregate(n=Sum("amount"))["n"] or 0
        )


class TicketBooking(models.Model):
    STATUS = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="bookings",
    )

    event = models.ForeignKey(
        Event,
        on_delete=models.CASCADE,
        related_name="bookings",
    )

    quantity = models.PositiveSmallIntegerField(default=1)
    amount = models.PositiveIntegerField(default=0)

    status = models.CharField(
        max_length=10,
        choices=STATUS,
        default="pending",
    )

    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]


# =========================================================
# DONATIONS
# =========================================================

class DonationCampaign(models.Model):
    title = models.CharField(
        max_length=150,
        default="Pads for Her",
    )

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
        return (
            self.donations.filter(status="confirmed")
            .aggregate(total=Sum("amount"))["total"] or 0
        )


class Donation(models.Model):
    STATUS = [
        ("pending", "Pending"),
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
    ]

    user = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="donations",
    )

    event = models.ForeignKey(
        Event,
        on_delete=models.SET_NULL,
        related_name="donations",
        null=True,
        blank=True,
    )

    campaign = models.ForeignKey(
        DonationCampaign,
        on_delete=models.PROTECT,
        related_name="donations",
        null=True,
        blank=True,
    )

    amount = models.PositiveIntegerField()
    is_anonymous = models.BooleanField(default=False)

    status = models.CharField(
        max_length=10,
        choices=STATUS,
        default="pending",
    )

    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created"]

    def __str__(self):
        return f"Donation {self.pk} - KES {self.amount}"


# =========================================================
# LEARN
# =========================================================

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

    summary = models.CharField(
        max_length=250,
        help_text="One or two sentences shown on the card",
    )

    body = models.TextField()

    key_points = models.TextField(
        blank=True,
        help_text="Key takeaways, one per line",
    )

    topic = models.CharField(
        max_length=20,
        choices=LESSON_TOPICS,
    )

    publish_date = models.DateField(
        default=timezone.localdate,
        help_text=(
            "Lesson appears on this date. Use a future date "
            "to schedule it."
        ),
    )

    source_name = models.CharField(
        max_length=150,
        blank=True,
    )

    source_url = models.URLField(blank=True)
    is_published = models.BooleanField(default=True)

    class Meta:
        ordering = ["-publish_date"]

    @property
    def takeaways(self):
        return [
            line.strip()
            for line in self.key_points.splitlines()
            if line.strip()
        ]

    def __str__(self):
        return self.title


# =========================================================
# AWARENESS ARTICLES
# =========================================================

class AwarenessArticle(models.Model):
    """
    Written by moderators in the admin page.
    Members can't publish these.
    """

    title = models.CharField(max_length=200)
    slug = models.SlugField(unique=True)

    summary = models.CharField(max_length=300)
    body = models.TextField(
        help_text="Plain text. Leave a blank line between paragraphs."
    )

    warning_signs = models.TextField(
        blank=True,
        help_text="One sign per line.",
    )

    when_to_seek_help = models.TextField(
        blank=True,
        help_text="Plain text. Blank line between paragraphs.",
    )

    sources = models.TextField(
        help_text=(
            "One per line, like: "
            "World Health Organization | https://..."
        )
    )

    search_term = models.CharField(
        max_length=60,
        blank=True,
        help_text=(
            "Word used to find members’ stories, "
            "e.g. endometriosis"
        ),
    )

    reviewed_by = models.CharField(
        max_length=200,
        blank=True,
        help_text=(
            "Name and role of the health professional "
            "who checked it"
        ),
    )

    last_reviewed = models.DateField(null=True, blank=True)
    published = models.BooleanField(default=False)
    created = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["title"]

    def __str__(self):
        return self.title

    def clean(self):
        if self.published and not (
            self.sources.strip()
            and self.reviewed_by.strip()
            and self.last_reviewed
        ):
            raise ValidationError(
                "To publish, add the sources, who reviewed it, "
                "and the date it was reviewed."
            )


# =========================================================
# CLEAN UP AI EMBEDDINGS WHEN CONTENT IS DELETED
# =========================================================

@receiver(post_delete, sender=Post)
def drop_post_embedding(sender, instance, **kwargs):
    IntelligenceEmbedding.objects.filter(
        content_type="post",
        object_id=instance.pk,
    ).delete()


class EmailOTP(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="email_otp",
    )
    code_hash = models.CharField(max_length=64)
    expires_at = models.DateTimeField()
    sent_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Email verification for {self.user.username}"

class LoginOTP(models.Model):
    user = models.OneToOneField(
        User,
        on_delete=models.CASCADE,
        related_name="login_otp",
    )

    code_hash = models.CharField(max_length=64)
    expires_at = models.DateTimeField()
    sent_at = models.DateTimeField()
    attempts = models.PositiveSmallIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Login verification for {self.user.username}"