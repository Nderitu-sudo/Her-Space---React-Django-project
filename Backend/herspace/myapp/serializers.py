
from django.contrib.auth.models import User
from rest_framework import serializers

from .models import (
    Profile,
    UserIntelligenceProfile,
    IntelligenceEmbedding,
    RecommendationFeedback,
    Post,
    Comment,
    ContactMessage,
    Opportunity,
    Share,
    CycleEntry,
    CycleSetting,
    Event,
    TicketBooking,
    DonationCampaign,
    AwarenessArticle,
    Report,
)

import io
import uuid
from PIL import Image, ImageOps
from django.core.files.base import ContentFile
from datetime import timedelta
from django.utils import timezone


# =========================================================
# REGISTRATION AND AUTHENTICATION
# =========================================================

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True,
        min_length=8,
    )

    is_public = serializers.BooleanField(
        required=False,
        default=True,
        write_only=True,
    )

    class Meta:
        model = User
        fields = ("username", "email", "password", "is_public")

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError(
                "An account with this email already exists."
            )
        return value

    def create(self, validated_data):
        is_public = validated_data.pop("is_public", True)

        user = User.objects.create_user(
            **validated_data,
            is_active=False,
        )

        Profile.objects.create(
            user=user,
            is_public=is_public,
        )

        return user


class EmailTokenSerializer(serializers.Serializer):
    """
    Validates email and password without issuing JWT tokens.
    JWT tokens are issued only after login OTP verification.
    """

    username = serializers.EmailField()

    password = serializers.CharField(
        write_only=True,
        trim_whitespace=False,
    )

    def validate(self, attrs):
        email = attrs["username"].strip()
        password = attrs["password"]

        user = User.objects.filter(
            email__iexact=email
        ).first()

        if not user or not user.check_password(password):
            raise serializers.ValidationError(
                "Invalid email or password."
            )

        if not user.is_active:
            raise serializers.ValidationError(
                "This account is inactive or has not been verified."
            )

        attrs["user"] = user
        return attrs


# =========================================================
# SHARED AUTHOR HELPERS
# =========================================================

def display_author(obj):
    """Never expose the identity of an anonymous author."""
    return "Anonymous" if obj.is_anonymous else obj.author.username


def is_mine(serializer, obj):
    request = serializer.context.get("request")

    return bool(
        request
        and request.user.is_authenticated
        and obj.author_id == request.user.id
    )


def display_author_avatar(obj, serializer):
    if obj.is_anonymous:
        return None

    try:
        profile = obj.author.profile

        if not profile.avatar:
            return None

        request = serializer.context.get("request")
        url = profile.avatar.url

        return request.build_absolute_uri(url) if request else url

    except Profile.DoesNotExist:
        return None


# =========================================================
# POSTS
# =========================================================

class PostSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()
    me_too = serializers.SerializerMethodField()
    comment_count = serializers.SerializerMethodField()
    i_reacted = serializers.SerializerMethodField()
    author_avatar = serializers.SerializerMethodField()

    class Meta:
        model = Post

        fields = (
            "id",
            "title",
            "body",
            "topic",
            "is_anonymous",
            "created",
            "author",
            "author_avatar",
            "is_mine",
            "me_too",
            "comment_count",
            "i_reacted",
        )

        read_only_fields = ("id", "created")

    def get_author_avatar(self, obj):
        return display_author_avatar(obj, self)

    def get_author(self, obj):
        return display_author(obj)

    def get_is_mine(self, obj):
        return is_mine(self, obj)

    def get_me_too(self, obj):
        n = getattr(obj, "me_too_count", None)
        return n if n is not None else obj.reactions.count()

    def get_comment_count(self, obj):
        n = getattr(obj, "comment_total", None)
        return n if n is not None else obj.comments.count()

    def get_i_reacted(self, obj):
        request = self.context.get("request")

        if not (request and request.user.is_authenticated):
            return False

        return obj.reactions.filter(user=request.user).exists()


# =========================================================
# COMMENTS
# =========================================================

class CommentSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()
    author_avatar = serializers.SerializerMethodField()

    class Meta:
        model = Comment

        fields = (
            "id",
            "body",
            "is_anonymous",
            "created",
            "author",
            "author_avatar",
            "is_mine",
        )

        read_only_fields = ("id", "created")

    def get_author(self, obj):
        return display_author(obj)

    def get_author_avatar(self, obj):
        return display_author_avatar(obj, self)

    def get_is_mine(self, obj):
        return is_mine(self, obj)


# =========================================================
# CONTACT
# =========================================================

class ContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage

        fields = (
            "name",
            "email",
            "subject",
            "message",
        )


# =========================================================
# OPPORTUNITIES
# =========================================================

class OpportunitySerializer(serializers.ModelSerializer):
    class Meta:
        model = Opportunity

        fields = (
            "id",
            "title",
            "organisation",
            "type",
            "description",
            "cost",
            "deadline",
            "url",
        )


# =========================================================
# IMAGE PROCESSING
# =========================================================

MAX_PHOTO_BYTES = 5 * 1024 * 1024


def clean_image(upload):
    """
    Re-save the photo as JPEG, removing GPS and camera metadata.
    """

    img = Image.open(upload)

    img = ImageOps.exif_transpose(img)
    img.thumbnail((1600, 1600))

    if img.mode in ("RGBA", "LA") or (
        img.mode == "P" and "transparency" in img.info
    ):
        img = img.convert("RGBA")

        background = Image.new("RGB", img.size, "white")

        background.paste(
            img,
            mask=img.split()[-1],
        )

        img = background

    else:
        img = img.convert("RGB")

    buf = io.BytesIO()

    img.save(
        buf,
        format="JPEG",
        quality=85,
    )

    return ContentFile(
        buf.getvalue(),
        name=f"{uuid.uuid4().hex}.jpg",
    )


# =========================================================
# PROFILE
# =========================================================

class ProfileSerializer(serializers.ModelSerializer):
    avatar = serializers.ImageField(
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Profile

        fields = (
            "bio",
            "avatar",
            "is_public",
        )

    def validate_avatar(self, f):
        if f is None:
            return f

        if f.size > MAX_PHOTO_BYTES:
            raise serializers.ValidationError(
                "That photo is too big. Please choose one under 5 MB."
            )

        try:
            return clean_image(f)

        except Exception:
            raise serializers.ValidationError(
                "We couldn't read that image. Try a JPG, PNG or WebP."
            )


# =========================================================
# SHARES
# =========================================================

class ShareSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    is_mine = serializers.SerializerMethodField()
    likes = serializers.SerializerMethodField()
    i_liked = serializers.SerializerMethodField()

    image = serializers.ImageField(
        required=False,
        allow_null=True,
    )

    class Meta:
        model = Share

        fields = (
            "id",
            "share_type",
            "image",
            "title",
            "creator",
            "external_url",
            "caption",
            "alt_text",
            "category",
            "is_anonymous",
            "created",
            "author",
            "is_mine",
            "likes",
            "i_liked",
        )

        read_only_fields = (
            "id",
            "created",
            "author",
            "is_mine",
            "likes",
            "i_liked",
        )

    def validate_image(self, f):
        if f is None:
            return f

        if f.size > MAX_PHOTO_BYTES:
            raise serializers.ValidationError(
                "That photo is too big. Please choose one under 5 MB."
            )

        try:
            return clean_image(f)

        except Exception:
            raise serializers.ValidationError(
                "We couldn't read that image. Try a JPG, PNG or WebP."
            )

    def validate(self, attrs):
        instance = self.instance

        share_type = attrs.get(
            "share_type",
            instance.share_type if instance else "photo",
        )

        image = attrs.get(
            "image",
            instance.image if instance else None,
        )

        title = attrs.get(
            "title",
            instance.title if instance else "",
        )

        external_url = attrs.get(
            "external_url",
            instance.external_url if instance else "",
        )

        if share_type == "photo":
            if not image:
                raise serializers.ValidationError({
                    "image": "Please choose a photo to share."
                })

        else:
            if not title or not title.strip():
                raise serializers.ValidationError({
                    "title": (
                        "Please enter the title of what you're sharing."
                    )
                })

            if not external_url:
                raise serializers.ValidationError({
                    "external_url": (
                        "Please provide a link to the content."
                    )
                })

        return attrs

    def get_author(self, obj):
        return display_author(obj)

    def get_is_mine(self, obj):
        return is_mine(self, obj)

    def get_likes(self, obj):
        n = getattr(obj, "like_count", None)
        return n if n is not None else obj.likes.count()

    def get_i_liked(self, obj):
        request = self.context.get("request")

        if not (request and request.user.is_authenticated):
            return False

        return obj.likes.filter(user=request.user).exists()


# =========================================================
# CYCLE TRACKING
# =========================================================

class CycleEntrySerializer(serializers.ModelSerializer):
    class Meta:
        model = CycleEntry

        fields = (
            "id",
            "date",
            "is_period",
            "flow",
            "mood",
            "symptoms",
        )

        read_only_fields = ("id",)

    def validate_date(self, value):
        if value > timezone.localdate() + timedelta(days=1):
            raise serializers.ValidationError(
                "You can’t log a day that far ahead."
            )

        return value

    def validate(self, attrs):
        if not attrs.get("is_period"):
            attrs["flow"] = ""

        return attrs


# =========================================================
# EVENTS
# =========================================================

class EventSerializer(serializers.ModelSerializer):
    is_internal = serializers.BooleanField(read_only=True)
    tickets_left = serializers.SerializerMethodField()
    raised = serializers.SerializerMethodField()

    class Meta:
        model = Event

        fields = (
            "id",
            "title",
            "category",
            "description",
            "starts",
            "venue",
            "external_url",
            "is_internal",
            "ticket_price",
            "capacity",
            "tickets_left",
            "donation_goal",
            "donation_purpose",
            "raised",
        )

    def get_tickets_left(self, obj):
        return obj.tickets_left()

    def get_raised(self, obj):
        return obj.raised()


# =========================================================
# DONATION CAMPAIGN
# =========================================================

class DonationCampaignSerializer(serializers.ModelSerializer):
    raised = serializers.SerializerMethodField()
    progress = serializers.SerializerMethodField()

    class Meta:
        model = DonationCampaign

        fields = (
            "id",
            "title",
            "description",
            "goal",
            "raised",
            "progress",
        )

    def get_raised(self, obj):
        return obj.raised()

    def get_progress(self, obj):
        if not obj.goal:
            return 0

        return min(
            round((obj.raised() / obj.goal) * 100),
            100,
        )


# =========================================================
# TICKETS
# =========================================================

class TicketSerializer(serializers.ModelSerializer):
    event_title = serializers.CharField(
        source="event.title",
        read_only=True,
    )

    event_starts = serializers.DateTimeField(
        source="event.starts",
        read_only=True,
    )

    class Meta:
        model = TicketBooking

        fields = (
            "id",
            "event",
            "event_title",
            "event_starts",
            "quantity",
            "amount",
            "status",
            "created",
        )


# =========================================================
# AWARENESS ARTICLES
# =========================================================

def _paragraphs(text):
    return [
        p.strip()
        for p in text.replace("\r", "").split("\n\n")
        if p.strip()
    ]


def _lines(text):
    return [
        line.strip()
        for line in text.replace("\r", "").split("\n")
        if line.strip()
    ]


class AwarenessSerializer(serializers.ModelSerializer):
    body = serializers.SerializerMethodField()
    warning_signs = serializers.SerializerMethodField()
    when_to_seek_help = serializers.SerializerMethodField()
    sources = serializers.SerializerMethodField()

    class Meta:
        model = AwarenessArticle

        fields = (
            "slug",
            "title",
            "summary",
            "body",
            "warning_signs",
            "when_to_seek_help",
            "sources",
            "search_term",
            "reviewed_by",
            "last_reviewed",
        )

    def get_body(self, obj):
        return _paragraphs(obj.body)

    def get_warning_signs(self, obj):
        return _lines(obj.warning_signs)

    def get_when_to_seek_help(self, obj):
        return _paragraphs(obj.when_to_seek_help)

    def get_sources(self, obj):
        out = []

        for line in _lines(obj.sources):
            name, _, url = line.partition("|")
            url = url.strip()

            if url.startswith(("http://", "https://")):
                out.append({
                    "name": name.strip(),
                    "url": url,
                })

        return out


# =========================================================
# HER SPACE INTELLIGENCE PROFILE
# =========================================================

class UserIntelligenceProfileSerializer(serializers.ModelSerializer):

    interests = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False,
    )

    skills = serializers.ListField(
        child=serializers.CharField(max_length=100),
        required=False,
    )

    career_goals = serializers.ListField(
        child=serializers.CharField(max_length=150),
        required=False,
    )

    preferred_opportunity_types = serializers.ListField(
        child=serializers.ChoiceField(
            choices=[
                ("training", "Training"),
                ("scholarship", "Scholarship"),
                ("programme", "Programme"),
            ]
        ),
        required=False,
    )

    class Meta:
        model = UserIntelligenceProfile

        fields = (
            "education_level",
            "field_of_study",
            "interests",
            "skills",
            "career_goals",
            "preferred_opportunity_types",
            "preferred_location",
            "open_to_remote",
            "activity_personalization",
            "allow_ai_matching",
            "allow_ai_post_processing",
            "updated_at",
        )

        read_only_fields = ("updated_at",)

    def validate_interests(self, value):
        return list(
            dict.fromkeys(
                item.strip()
                for item in value
                if item.strip()
            )
        )

    def validate_skills(self, value):
        return list(
            dict.fromkeys(
                item.strip()
                for item in value
                if item.strip()
            )
        )

    def validate_career_goals(self, value):
        return list(
            dict.fromkeys(
                item.strip()
                for item in value
                if item.strip()
            )
        )
