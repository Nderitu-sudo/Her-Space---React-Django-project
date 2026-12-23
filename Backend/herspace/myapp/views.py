
from datetime import timedelta
import hashlib
import hmac
import math
import re
import secrets

import requests

from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import transaction
from django.db.models import Count, Q
from django.utils import timezone
from django.utils.encoding import force_bytes
from django.utils.http import (
    urlsafe_base64_encode,
    urlsafe_base64_decode,
)

from rest_framework import generics, permissions, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.tokens import RefreshToken

from .models import (
    Profile,
    EmailOTP,
    LoginOTP,
    UserIntelligenceProfile,
    Post,
    Reaction,
    Report,
    Opportunity,
    Share,
    ShareLike,
    CycleEntry,
    CycleSetting,
    Event,
    TicketBooking,
    DonationCampaign,
    AwarenessArticle,
    IntelligenceEmbedding,
    RecommendationFeedback,

)

from .serializers import (
    RegisterSerializer,
    EmailTokenSerializer,
    PostSerializer,
    CommentSerializer,
    ContactSerializer,
    OpportunitySerializer,
    ShareSerializer,
    CycleEntrySerializer,
    EventSerializer,
    TicketSerializer,
    ProfileSerializer,
    UserIntelligenceProfileSerializer,
    AwarenessSerializer,
    DonationCampaignSerializer,
)


# =========================================================
# REGISTRATION AND EMAIL OTP VERIFICATION
# =========================================================

OTP_EXPIRY_MINUTES = 10
OTP_RESEND_SECONDS = 60
OTP_MAX_ATTEMPTS = 5


def hash_email_otp(user, code):
    """Hash an OTP using Django's secret key."""

    message = f"{user.pk}:{code}".encode("utf-8")

    return hmac.new(
        settings.SECRET_KEY.encode("utf-8"),
        message,
        hashlib.sha256,
    ).hexdigest()


def send_email_otp(user):
    """Generate, store and send a six-digit verification code."""

    code = str(secrets.randbelow(1000000)).zfill(6)
    now = timezone.now()

    EmailOTP.objects.update_or_create(
        user=user,
        defaults={
            "code_hash": hash_email_otp(user, code),
            "expires_at": now + timedelta(
                minutes=OTP_EXPIRY_MINUTES
            ),
            "sent_at": now,
            "attempts": 0,
        },
    )


    send_mail(
        subject="Verify your Her Space account",
        message=(
            f"Hello {user.username},\n\n"
            f"Your Her Space verification code is: {code}\n\n"
            f"This code expires in {OTP_EXPIRY_MINUTES} minutes.\n\n"
            "Do not share this code with anyone.\n\n"
            "If you did not create this account, ignore this email."
        ),
        from_email=settings.DEFAULT_FROM_EMAIL,
        recipient_list=[user.email],
        fail_silently=False,
    )

def send_login_otp(user):
    """Generate, store and email a separate login verification code."""

    code = str(secrets.randbelow(1000000)).zfill(6)
    now = timezone.now()

    LoginOTP.objects.update_or_create(
        user=user,
        defaults={
            "code_hash": hash_email_otp(user, code),
            "expires_at": now + timedelta(minutes=OTP_EXPIRY_MINUTES),
            "sent_at": now,
            "attempts": 0,
        },
    )

    try:
        send_mail(
            subject="Your Her Space login code",
            message=(
                f"Hello {user.username},\n\n"
                f"Your Her Space login verification code is: {code}\n\n"
                f"This code expires in {OTP_EXPIRY_MINUTES} minutes.\n\n"
                "Do not share this code with anyone. "
                "If you did not try to log in, you can ignore this email."
            ),
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[user.email],
            fail_silently=False,
        )
    except Exception:
        LoginOTP.objects.filter(user=user).delete()
        raise

class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.save()

        user.is_active = False
        user.save(update_fields=["is_active"])

        try:
            send_email_otp(user)

        except Exception:
            return Response(
                {
                    "detail": (
                        "Your account was created, but we could not "
                        "send your verification email. Please request "
                        "a new code."
                    ),
                    "email": user.email,
                    "requires_verification": True,
                },
                status=503,
            )

        return Response(
            {
                "detail": (
                    "Account created. Check your email "
                    "for your verification code."
                ),
                "email": user.email,
                "requires_verification": True,
            },
            status=201,
        )


class VerifyEmailView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]

    def post(self, request):
        email = str(
            request.data.get("email", "")
        ).strip()

        code = str(
            request.data.get("code", "")
        ).strip()

        if not email or not re.fullmatch(r"\d{6}", code):
            return Response(
                {
                    "detail": (
                        "Enter your email and valid six-digit code."
                    )
                },
                status=400,
            )

        user = User.objects.filter(
            email__iexact=email,
            is_active=False,
        ).first()

        if not user:
            return Response(
                {"detail": "Invalid or expired verification code."},
                status=400,
            )

        try:
            otp = EmailOTP.objects.get(user=user)

        except EmailOTP.DoesNotExist:
            return Response(
                {"detail": "Invalid or expired verification code."},
                status=400,
            )

        if timezone.now() >= otp.expires_at:
            otp.delete()

            return Response(
                {
                    "detail": (
                        "Your verification code has expired. "
                        "Please request a new one."
                    )
                },
                status=400,
            )

        if otp.attempts >= OTP_MAX_ATTEMPTS:
            return Response(
                {
                    "detail": (
                        "Too many incorrect attempts. "
                        "Please request a new verification code."
                    )
                },
                status=429,
            )

        otp.attempts += 1
        otp.save(update_fields=["attempts"])

        submitted_hash = hash_email_otp(user, code)

        if not hmac.compare_digest(
            otp.code_hash,
            submitted_hash,
        ):
            return Response(
                {"detail": "Incorrect verification code."},
                status=400,
            )

        user.is_active = True
        user.save(update_fields=["is_active"])

        otp.delete()

        return Response(
            {
                "detail": (
                    "Email verified successfully. "
                    "You can now log in."
                ),
                "verified": True,
            },
            status=200,
        )


class ResendOTPView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]

    def post(self, request):
        email = str(
            request.data.get("email", "")
        ).strip()

        generic_response = {
            "detail": (
                "If an unverified account uses that email, "
                "a verification code will be sent."
            )
        }

        if not email:
            return Response(generic_response, status=200)

        user = User.objects.filter(
            email__iexact=email,
            is_active=False,
        ).first()

        if not user:
            return Response(generic_response, status=200)

        otp = EmailOTP.objects.filter(user=user).first()

        if otp:
            seconds_since_sent = (
                timezone.now() - otp.sent_at
            ).total_seconds()

            if seconds_since_sent < OTP_RESEND_SECONDS:
                return Response(
                    {
                        "detail": (
                            "Please wait before requesting "
                            "another verification code."
                        ),
                        "retry_after": max(
                            1,
                            int(
                                OTP_RESEND_SECONDS
                                - seconds_since_sent
                            ),
                        ),
                    },
                    status=429,
                )

        try:
            send_email_otp(user)

        except Exception:
            return Response(
                {
                    "detail": (
                        "We could not send a new code. "
                        "Please try again later."
                    )
                },
                status=503,
            )

        return Response(generic_response, status=200)


class LoginView(APIView):
    """
    Validate email and password, then require an email OTP.
    JWT tokens are not issued at this stage.
    """

    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]

    def post(self, request):
        serializer = EmailTokenSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data["user"]

        existing_otp = LoginOTP.objects.filter(user=user).first()

        # Enforce the resend cooldown even if the user repeats login.
        if existing_otp:
            seconds_since_sent = (
                timezone.now() - existing_otp.sent_at
            ).total_seconds()

            if seconds_since_sent < OTP_RESEND_SECONDS:
                return Response({
                    "detail": (
                        "A login verification code has already been sent. "
                        "Please check your email."
                    ),
                    "requires_otp": True,
                    "email": user.email,
                    "retry_after": max(
                        1,
                        int(OTP_RESEND_SECONDS - seconds_since_sent),
                    ),
                })

        try:
            send_login_otp(user)

        except Exception:
            return Response(
                {
                    "detail": (
                        "We could not send your login verification code. "
                        "Please try again."
                    )
                },
                status=503,
            )

        return Response({
            "detail": "A login verification code has been sent to your email.",
            "requires_otp": True,
            "email": user.email,
        })

class VerifyLoginOTPView(APIView):
    """
    Verify the login OTP and issue JWT tokens only after success.
    """

    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]

    def post(self, request):
        email = str(request.data.get("email", "")).strip()
        code = str(request.data.get("code", "")).strip()

        if not email or not re.fullmatch(r"\d{6}", code):
            return Response(
                {"detail": "Enter your email and valid six-digit code."},
                status=400,
            )

        user = User.objects.filter(
            email__iexact=email,
            is_active=True,
        ).first()

        if not user:
            return Response(
                {"detail": "Invalid or expired login code."},
                status=400,
            )

        try:
            otp = LoginOTP.objects.get(user=user)
        except LoginOTP.DoesNotExist:
            return Response(
                {"detail": "Invalid or expired login code."},
                status=400,
            )

        if timezone.now() >= otp.expires_at:
            otp.delete()
            return Response(
                {
                    "detail": (
                        "Your login code has expired. "
                        "Please log in again to request another."
                    )
                },
                status=400,
            )

        if otp.attempts >= OTP_MAX_ATTEMPTS:
            return Response(
                {
                    "detail": (
                        "Too many incorrect attempts. "
                        "Please request a new login code."
                    )
                },
                status=429,
            )

        otp.attempts += 1
        otp.save(update_fields=["attempts"])

        submitted_hash = hash_email_otp(user, code)

        if not hmac.compare_digest(otp.code_hash, submitted_hash):
            return Response(
                {"detail": "Incorrect login code."},
                status=400,
            )

        # The OTP is valid. Remove it before issuing authentication tokens.
        otp.delete()

        refresh = RefreshToken.for_user(user)

        return Response({
            "detail": "Login successful.",
            "refresh": str(refresh),
            "access": str(refresh.access_token),
            "username": user.username,
        })


class ResendLoginOTPView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]

    def post(self, request):
        email = str(request.data.get("email", "")).strip()

        generic_response = {
            "detail": (
                "If an eligible account uses that email, "
                "a login verification code will be sent."
            )
        }

        if not email:
            return Response(generic_response, status=200)

        user = User.objects.filter(
            email__iexact=email,
            is_active=True,
        ).first()

        if not user:
            return Response(generic_response, status=200)

        otp = LoginOTP.objects.filter(user=user).first()

        if otp:
            seconds_since_sent = (
                timezone.now() - otp.sent_at
            ).total_seconds()

            if seconds_since_sent < OTP_RESEND_SECONDS:
                return Response(
                    {
                        "detail": (
                            "Please wait before requesting "
                            "another login code."
                        ),
                        "retry_after": max(
                            1,
                            int(OTP_RESEND_SECONDS - seconds_since_sent),
                        ),
                    },
                    status=429,
                )

        try:
            send_login_otp(user)

        except Exception:
            return Response(
                {
                    "detail": (
                        "We could not send a new login code. "
                        "Please try again later."
                    )
                },
                status=503,
            )

        return Response(generic_response, status=200)
# =========================================================
# MEMBER PROFILE
# =========================================================

class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = Profile.objects.get_or_create(
            user=request.user
        )

        profile_data = ProfileSerializer(
            profile,
            context={"request": request}
        ).data

        return Response({
            "username": request.user.username,
            "email": request.user.email,
            "joined": request.user.date_joined,
            **profile_data,
        })

    def patch(self, request):
        profile, _ = Profile.objects.get_or_create(
            user=request.user
        )

        serializer = ProfileSerializer(
            profile,
            data=request.data,
            partial=True,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response({
            "username": request.user.username,
            "email": request.user.email,
            "joined": request.user.date_joined,
            **serializer.data,
        })


# =========================================================
# HER SPACE INTELLIGENCE PROFILE
# =========================================================

class UserIntelligenceProfileView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = UserIntelligenceProfile.objects.get_or_create(
            user=request.user
        )

        serializer = UserIntelligenceProfileSerializer(profile)

        return Response(serializer.data)

    def patch(self, request):
        profile, _ = UserIntelligenceProfile.objects.get_or_create(
            user=request.user
        )

        serializer = UserIntelligenceProfileSerializer(
            profile,
            data=request.data,
            partial=True
        )

        serializer.is_valid(raise_exception=True)
        profile = serializer.save()

        if not profile.allow_ai_post_processing:
            IntelligenceEmbedding.objects.filter(
                content_type="post",
                object_id__in=Post.objects.filter(
                    author=request.user
                ).values_list("pk", flat=True),
            ).delete()

        return Response(serializer.data)


# =========================================================
# CONTENT PERMISSIONS
# =========================================================

class IsOwnerOrReadOnly(permissions.BasePermission):
    """Only the author can edit or delete their own content."""

    def has_object_permission(self, request, view, obj):
        if view.action in ("update", "partial_update", "destroy"):
            return obj.author_id == request.user.id

        return True


# =========================================================
# POSTS
# =========================================================

class PostViewSet(viewsets.ModelViewSet):
    serializer_class = PostSerializer

    permission_classes = [
        permissions.IsAuthenticatedOrReadOnly,
        IsOwnerOrReadOnly,
    ]

    def get_queryset(self):
        qs = Post.objects.select_related("author").annotate(
            me_too_count=Count("reactions", distinct=True),
            comment_total=Count("comments", distinct=True),
        )

        topic = self.request.query_params.get("topic")

        if topic:
            qs = qs.filter(topic=topic)

        return qs

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    @action(
        detail=False,
        methods=["get"],
        permission_classes=[permissions.IsAuthenticated]
    )
    def mine(self, request):
        posts = self.get_queryset().filter(
            author=request.user
        )

        return Response(
            self.get_serializer(posts, many=True).data
        )

    @action(detail=True, methods=["post"], url_path="me-too")
    def me_too(self, request, pk=None):
        post = self.get_object()

        _, created = Reaction.objects.get_or_create(
            user=request.user,
            post=post
        )

        if not created:
            Reaction.objects.filter(
                user=request.user,
                post=post
            ).delete()

        return Response({
            "me_too": post.reactions.count(),
            "i_reacted": created,
        })

    @action(detail=True, methods=["get", "post"])
    def comments(self, request, pk=None):
        post = self.get_object()

        if request.method == "GET":
            qs = post.comments.select_related("author")

            return Response(
                CommentSerializer(
                    qs,
                    many=True,
                    context={"request": request}
                ).data
            )

        serializer = CommentSerializer(
            data=request.data,
            context={"request": request}
        )

        serializer.is_valid(raise_exception=True)

        serializer.save(
            author=request.user,
            post=post
        )

        return Response(serializer.data, status=201)

    @action(detail=True, methods=["post"])
    def report(self, request, pk=None):
        post = self.get_object()

        Report.objects.get_or_create(
            reporter=request.user,
            post=post,
            defaults={
                "reason": str(
                    request.data.get("reason", "")
                )[:500]
            },
        )

        return Response(
            {"detail": "Reported. A moderator will take a look."},
            status=201
        )


# =========================================================
# CONTACT
# =========================================================

class ContactView(generics.CreateAPIView):
    serializer_class = ContactSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]


# =========================================================
# OPPORTUNITIES
# =========================================================

class OpportunityViewSet(viewsets.ReadOnlyModelViewSet):
    """Public list of opportunities that haven't closed."""

    serializer_class = OpportunitySerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Opportunity.objects.filter(
            deadline__gte=timezone.localdate()
        )


# =========================================================
# HER SPACE INTELLIGENCE MATCHING
# =========================================================

INTELLIGENCE_SYNONYMS = [
    ("technology", "tech", "information technology", "it", "computing"),
    ("software development", "software engineering", "programming", "coding"),
    ("artificial intelligence", "ai", "machine learning", "deep learning"),
    ("cybersecurity", "cyber security", "information security", "ethical hacking"),
    ("networking", "computer networks", "network engineering", "telecommunications", "telecoms"),
    ("entrepreneurship", "entrepreneur", "startup", "business creation"),
    ("finance", "financial literacy", "financial management", "money management", "personal finance"),
    ("accounting", "bookkeeping", "financial accounting"),
    ("investment", "investing", "stock market", "wealth management"),
    ("leadership", "management", "team management"),
    ("communication", "public speaking", "presentation skills"),
    ("marketing", "digital marketing", "social media marketing"),
    ("graphic design", "visual design", "ui design", "ux design"),
    ("web development", "frontend development", "backend development"),
    ("human resources", "hr", "talent management"),
    ("education", "teaching", "tutoring", "academic development"),
    ("scholarship", "scholarships", "bursary", "bursaries", "financial aid"),
    ("internship", "internships", "industrial attachment", "work placement"),
    ("mentorship", "mentor", "mentoring", "career guidance"),
    ("career development", "career growth", "professional development"),
    ("mental health", "emotional wellbeing", "psychological wellbeing"),
    ("women empowerment", "female empowerment", "gender equality"),
    ("content creation", "content creator", "digital content"),
    ("photography", "photo editing"),
    ("fashion", "style", "fashion design"),
    ("healthcare", "health care", "medicine", "public health"),
    ("research", "academic research", "scientific research"),
    ("project management", "project planning", "programme management"),
]

INTELLIGENCE_STOP_WORDS = {
    "and", "the", "for", "with", "from", "into", "this",
    "that", "your", "you", "are", "has", "have", "will",
    "can", "our", "was", "were", "but", "not", "about",
    "their", "they", "them", "she", "her", "his", "its",
    "who", "what", "when", "where", "which", "while",
    "been", "being", "also", "some", "more", "most",
    "very", "much", "many", "such", "than", "then",
    "there", "here", "how", "why", "all", "any", "each",
    "both", "other", "new", "get", "got", "make", "made",
    "using", "use", "used", "work", "working", "learn",
    "learning", "help", "helping",
}

MIN_OPPORTUNITY_MATCH_SCORE = 15
MIN_POST_MATCH_SCORE = 18


def normalize_intelligence_text(value):
    if value is None:
        return ""

    text = str(value).lower().strip()
    text = text.replace("&", " and ")
    text = re.sub(r"[_/]", " ", text)
    text = re.sub(r"[^a-z0-9+#\s-]", " ", text)
    text = re.sub(r"\s+", " ", text)

    return text.strip()


def intelligence_keywords(value):
    if not value:
        return set()

    if isinstance(value, (list, tuple, set)):
        value = " ".join(str(item) for item in value)

    words = re.findall(
        r"[a-zA-Z0-9+#]+",
        normalize_intelligence_text(value),
    )

    return {
        word for word in words
        if len(word) > 2 and word not in INTELLIGENCE_STOP_WORDS
    }


def get_profile_items(value):
    if not value:
        return []

    items = value if isinstance(value, (list, tuple, set)) else [value]
    cleaned = []

    for item in items:
        phrase = normalize_intelligence_text(item)

        if phrase and phrase not in cleaned:
            cleaned.append(phrase)

    return cleaned


def get_synonyms(phrase):
    phrase = normalize_intelligence_text(phrase)
    matches = {phrase}

    for group in INTELLIGENCE_SYNONYMS:
        normalized_group = {
            normalize_intelligence_text(term)
            for term in group
        }

        if phrase in normalized_group:
            matches.update(normalized_group)
            break

    return matches


def phrase_matches_content(phrase, content):
    normalized_content = normalize_intelligence_text(content)

    if not normalized_content:
        return False

    for alternative in get_synonyms(phrase):
        if not alternative:
            continue

        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(alternative)
            + r"(?![a-z0-9])"
        )

        if re.search(pattern, normalized_content):
            return True

    phrase_words = intelligence_keywords(phrase)
    content_words = intelligence_keywords(normalized_content)

    if len(phrase_words) >= 2:
        overlap = phrase_words.intersection(content_words)

        if len(overlap) >= max(2, round(len(phrase_words) * 0.7)):
            return True

    return False


def score_profile_groups(profile, content, groups):
    total_score = 0
    reasons = []

    for value, weight, reason in groups:
        items = get_profile_items(value)

        if not items:
            continue

        matched = [
            item for item in items
            if phrase_matches_content(item, content)
        ]

        if matched:
            total_score += round(weight * len(matched) / len(items))
            reasons.append(reason)

    return total_score, reasons


def score_intelligence_match(
    profile,
    title,
    description,
    organisation="",
    category="",
):
    content = " ".join([
        str(title or ""),
        str(description or ""),
        str(organisation or ""),
        str(category or ""),
    ])

    groups = [
        (profile.interests, 40, "Matches your interests"),
        (profile.career_goals, 30, "Aligns with your career goals"),
        (profile.skills, 15, "Relates to your skills"),
        (profile.field_of_study, 15, "Relates to your field of study"),
    ]

    score, reasons = score_profile_groups(profile, content, groups)

    return min(score, 100), reasons


def score_post_match(profile, post):
    content = " ".join([
        str(post.title or ""),
        str(post.body or ""),
        str(post.topic or ""),
    ])

    groups = [
        (profile.interests, 50, "Related to your passions and interests"),
        (profile.career_goals, 25, "Connects with your goals"),
        (profile.skills, 15, "Related to your skills"),
        (profile.field_of_study, 10, "Related to your field of study"),
    ]

    score, reasons = score_profile_groups(profile, content, groups)

    return min(score, 100), reasons


# =========================================================
# SEMANTIC EMBEDDINGS
# =========================================================

def get_openai_embedding(text):
    """Obtain an embedding from OpenAI."""

    api_key = getattr(settings, "OPENAI_API_KEY", "")

    if not api_key or not text:
        return None

    model = getattr(
        settings,
        "OPENAI_EMBEDDING_MODEL",
        "text-embedding-3-small",
    )

    try:
        response = requests.post(
            "https://api.openai.com/v1/embeddings",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json",
            },
            json={
                "model": model,
                "input": text,
            },
            timeout=30,
        )

        response.raise_for_status()

        data = response.json()
        vector = data["data"][0]["embedding"]

        if not isinstance(vector, list):
            return None

        if not vector or not all(
            isinstance(value, (int, float))
            for value in vector
        ):
            return None

        return vector

    except (
        requests.RequestException,
        KeyError,
        IndexError,
        TypeError,
        ValueError,
    ):
        return None


def cosine_similarity(vector_a, vector_b):
    if not vector_a or not vector_b:
        return 0.0

    if len(vector_a) != len(vector_b):
        return 0.0

    try:
        dot = sum(
            a * b for a, b in zip(vector_a, vector_b)
        )

        magnitude_a = math.sqrt(
            sum(a * a for a in vector_a)
        )

        magnitude_b = math.sqrt(
            sum(b * b for b in vector_b)
        )

    except (TypeError, ValueError):
        return 0.0

    if not magnitude_a or not magnitude_b:
        return 0.0

    return dot / (magnitude_a * magnitude_b)


def content_embedding(content_type, obj, text):
    """Return an existing embedding or create a new one."""

    content_hash = hashlib.sha256(
        text.encode("utf-8")
    ).hexdigest()

    record, _ = IntelligenceEmbedding.objects.get_or_create(
        content_type=content_type,
        object_id=obj.pk,
    )

    if (
        record.status == "indexed"
        and record.content_hash == content_hash
        and record.embedding
    ):
        return record.embedding

    record.status = "pending"
    record.last_error = ""

    record.save(
        update_fields=[
            "status",
            "last_error",
            "updated_at",
        ]
    )

    vector = get_openai_embedding(text)

    if vector is None:
        record.status = "failed"
        record.last_error = "Embedding service unavailable."

        record.save(
            update_fields=[
                "status",
                "last_error",
                "updated_at",
            ]
        )

        return None

    record.embedding = vector
    record.content_hash = content_hash
    record.status = "indexed"
    record.indexed_at = timezone.now()
    record.last_error = ""

    record.save()

    return vector


def profile_embedding_text(profile):
    """Only explicit recommendation preferences are used."""

    sections = [
        ("Interests", profile.interests),
        ("Skills", profile.skills),
        ("Career goals", profile.career_goals),
        ("Field of study", profile.field_of_study),
        (
            "Education level",
            profile.get_education_level_display(),
        ),
        (
            "Opportunity types",
            profile.preferred_opportunity_types,
        ),
        (
            "Preferred location",
            profile.preferred_location,
        ),
    ]

    formatted_sections = []

    for label, value in sections:
        if not value:
            continue

        if isinstance(value, (list, tuple, set)):
            value = ", ".join(map(str, value))

        formatted_sections.append(f"{label}: {value}")

    return "\n".join(formatted_sections)


SENSITIVE_TOPICS = {"menstrual", "hygiene"}


def post_ai_processing_allowed(post):
    """Only eligible posts with author consent can be processed."""

    if getattr(post, "is_anonymous", False):
        return False

    if getattr(post, "topic", "") in SENSITIVE_TOPICS:
        return False

    try:
        return bool(
            post.author.intelligence_profile.allow_ai_post_processing
        )
    except (
        UserIntelligenceProfile.DoesNotExist,
        AttributeError,
    ):
        return False


def get_opportunity_location_score(profile, opportunity):
    """Apply small ranking adjustments for location and remote preferences."""

    score_adjustment = 0
    reasons = []

    preferred_location = normalize_intelligence_text(
        getattr(profile, "preferred_location", "")
    )

    content_location = normalize_intelligence_text(
        getattr(opportunity, "location", "")
    )

    if (
        preferred_location
        and content_location
        and preferred_location in content_location
    ):
        score_adjustment += 8
        reasons.append("Matches your preferred location")

    remote_value = getattr(
        opportunity,
        "is_remote",
        getattr(opportunity, "remote", None),
    )

    if remote_value is True and getattr(
        profile,
        "open_to_remote",
        False,
    ):
        score_adjustment += 5
        reasons.append("Remote opportunity matches your preferences")

    elif remote_value is True and not getattr(
        profile,
        "open_to_remote",
        False,
    ):
        score_adjustment -= 5

    return score_adjustment, reasons


# =========================================================
# RECOMMENDATION FEEDBACK
# =========================================================

class RecommendationFeedbackView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        content_type = request.data.get("content_type")
        object_id = request.data.get("object_id")
        feedback = request.data.get("feedback")

        allowed_types = {
            "opportunity",
            "event",
            "post",
        }

        allowed_feedback = {
            "relevant",
            "not_interested",
        }

        if content_type not in allowed_types:
            return Response(
                {"detail": "Invalid recommendation content type."},
                status=400,
            )

        if feedback not in allowed_feedback:
            return Response(
                {"detail": "Invalid feedback value."},
                status=400,
            )

        try:
            object_id = int(object_id)

            if object_id <= 0:
                raise ValueError

        except (TypeError, ValueError):
            return Response(
                {"detail": "A valid content ID is required."},
                status=400,
            )

        model_map = {
            "opportunity": Opportunity,
            "event": Event,
            "post": Post,
        }

        content = model_map[content_type].objects.filter(
            pk=object_id
        ).first()

        if not content:
            return Response(
                {"detail": "The recommended content could not be found."},
                status=404,
            )

        if content_type == "post":
            if content.author_id == request.user.id:
                return Response(
                    {
                        "detail": (
                            "You cannot rate your own post "
                            "as a recommendation."
                        )
                    },
                    status=400,
                )

            if not post_ai_processing_allowed(content):
                return Response(
                    {
                        "detail": (
                            "This post is not eligible "
                            "for recommendations."
                        )
                    },
                    status=404,
                )

        RecommendationFeedback.objects.update_or_create(
            user=request.user,
            content_type=content_type,
            object_id=object_id,
            defaults={
                "feedback": feedback,
            },
        )

        return Response({
            "detail": "Feedback saved.",
        })


# =========================================================
# RECOMMENDATIONS
# =========================================================

class OpportunityRecommendationsView(APIView):
    """
    Recommends opportunities, upcoming events and eligible posts.
    """

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        profile, _ = UserIntelligenceProfile.objects.get_or_create(
            user=request.user
        )

        has_preferences = any([
            profile.interests,
            profile.skills,
            profile.career_goals,
            profile.field_of_study,
        ])

        if not has_preferences:
            return Response({
                "profile_complete": False,
                "message": (
                    "Add your interests, skills or career goals "
                    "to receive personalized recommendations."
                ),
                "recommendation": None,
                "recommendations": [],
                "discovery": [],
                "posts": [],
                "semantic_matching": False,
            })

        profile_text = profile_embedding_text(profile)

        query_vector = (
            get_openai_embedding(profile_text)
            if profile.allow_ai_matching and profile_text
            else None
        )

        feedback = {
            (item.content_type, item.object_id): item.feedback
            for item in RecommendationFeedback.objects.filter(
                user=request.user
            )
        }

        candidates = []

        def add_candidate(
            kind,
            obj,
            title,
            description,
            extra="",
            category="",
        ):
            content = " ".join([
                str(title or ""),
                str(description or ""),
                str(extra or ""),
                str(category or ""),
            ])

            previous_feedback = feedback.get(
                (kind, obj.pk)
            )

            if previous_feedback == "not_interested":
                return

            keyword_score, reasons = score_intelligence_match(
                profile,
                title,
                description,
                extra,
                category,
            )

            match_score = keyword_score
            reasons = list(reasons)

            if query_vector is not None:
                vector = content_embedding(
                    kind,
                    obj,
                    content,
                )

                if vector is not None:
                    similarity = cosine_similarity(
                        query_vector,
                        vector,
                    )

                    semantic_score = round(
                        max(0, min(100, similarity * 100))
                    )

                    match_score = round(
                        semantic_score * 0.8
                        + keyword_score * 0.2
                    )

                    if similarity >= 0.65:
                        reasons.append("Strong semantic match")

                    elif similarity >= 0.45:
                        reasons.append("Related to your profile")

                    elif keyword_score > 0:
                        reasons.append(
                            "Matches your stated preferences"
                        )

            if kind == "opportunity":
                adjustment, location_reasons = (
                    get_opportunity_location_score(
                        profile,
                        obj,
                    )
                )

                match_score += adjustment
                reasons.extend(location_reasons)

            match_score = max(
                0,
                min(100, match_score),
            )

            if previous_feedback == "relevant":
                match_score = min(
                    100,
                    match_score + 5,
                )

                reasons.append(
                    "You previously marked this as relevant"
                )

            if not reasons:
                reasons.append(
                    "Suggested as something new to explore"
                )

            candidates.append({
                "kind": kind,
                "score": match_score,
                "reasons": list(dict.fromkeys(reasons)),
                "item": obj,
            })

        # OPPORTUNITIES

        opportunities = Opportunity.objects.filter(
            deadline__gte=timezone.localdate()
        )

        for opportunity in opportunities:
            if (
                profile.preferred_opportunity_types
                and opportunity.type
                not in profile.preferred_opportunity_types
            ):
                continue

            add_candidate(
                kind="opportunity",
                obj=opportunity,
                title=opportunity.title,
                description=opportunity.description,
                extra=opportunity.organisation,
                category=opportunity.type,
            )

        # UPCOMING EVENTS

        events = Event.objects.filter(
            starts__gte=timezone.now()
        )

        for event in events:
            add_candidate(
                kind="event",
                obj=event,
                title=event.title,
                description=event.description,
                extra=event.venue,
                category=getattr(event, "category", ""),
            )

        # COMMUNITY POSTS

        posts = Post.objects.exclude(
            author=request.user
        ).exclude(
            is_anonymous=True
        ).exclude(
            topic__in=SENSITIVE_TOPICS
        ).select_related(
            "author",
            "author__intelligence_profile",
        ).annotate(
            me_too_count=Count("reactions", distinct=True),
            comment_total=Count("comments", distinct=True),
        )

        for post in posts:
            if not post_ai_processing_allowed(post):
                continue

            add_candidate(
                kind="post",
                obj=post,
                title=post.title,
                description=post.body,
                extra=post.topic,
                category=post.topic,
            )

        # SORT CANDIDATES

        candidates.sort(
            key=lambda item: (
                item["score"],
                item["item"].pk,
            ),
            reverse=True,
        )

        context = {
            "request": request,
        }

        recommendations = []
        discovery = []
        recommended_posts = []

        # SERIALIZE RESULTS

        for candidate in candidates:
            kind = candidate["kind"]
            obj = candidate["item"]

            if kind == "opportunity":
                details = OpportunitySerializer(
                    obj,
                    context=context,
                ).data

            elif kind == "event":
                details = EventSerializer(
                    obj,
                    context=context,
                ).data

            else:
                details = PostSerializer(
                    obj,
                    context=context,
                ).data

            result = {
                "kind": kind,
                "match_score": candidate["score"],
                "match_reasons": candidate["reasons"],
                "details": details,
            }

            if kind == "post":
                if candidate["score"] >= MIN_POST_MATCH_SCORE:
                    recommended_posts.append(result)

            elif candidate["score"] >= MIN_OPPORTUNITY_MATCH_SCORE:
                recommendations.append(result)

            else:
                discovery.append(result)

        best_match = (
            recommendations[0]
            if recommendations
            else None
        )

        return Response({
            "profile_complete": True,
            "recommendation": best_match,
            "recommendations": recommendations[:10],
            "discovery": discovery[:10],
            "posts": recommended_posts[:5],
            "semantic_matching": query_vector is not None,
        })


# =========================================================
# SHARES
# =========================================================

class ShareViewSet(viewsets.ModelViewSet):
    serializer_class = ShareSerializer

    permission_classes = [
        permissions.IsAuthenticatedOrReadOnly,
        IsOwnerOrReadOnly,
    ]

    http_method_names = [
        "get",
        "post",
        "delete",
        "head",
        "options",
    ]

    def get_queryset(self):
        qs = Share.objects.select_related("author").annotate(
            like_count=Count("likes", distinct=True)
        )

        category = self.request.query_params.get("category")

        if category:
            qs = qs.filter(category=category)

        share_type = self.request.query_params.get("share_type")

        if share_type:
            qs = qs.filter(share_type=share_type)

        return qs

    def perform_create(self, serializer):
        serializer.save(author=self.request.user)

    @action(
        detail=False,
        methods=["get"],
        permission_classes=[permissions.IsAuthenticated]
    )
    def mine(self, request):
        shares = self.get_queryset().filter(
            author=request.user
        )

        return Response(
            self.get_serializer(shares, many=True).data
        )

    @action(detail=True, methods=["post"])
    def like(self, request, pk=None):
        share = self.get_object()

        _, created = ShareLike.objects.get_or_create(
            user=request.user,
            share=share
        )

        if not created:
            ShareLike.objects.filter(
                user=request.user,
                share=share
            ).delete()

        return Response({
            "likes": share.likes.count(),
            "i_liked": created,
        })

    @action(detail=True, methods=["post"])
    def report(self, request, pk=None):
        share = self.get_object()

        Report.objects.get_or_create(
            reporter=request.user,
            share=share,
            defaults={
                "reason": str(
                    request.data.get("reason", "")
                )[:500]
            },
        )

        return Response(
            {"detail": "Reported. A moderator will take a look."},
            status=201
        )


# =========================================================
# SEARCH
# =========================================================

class SearchView(APIView):
    """Search stories, members, events, opportunities and shares."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = request.query_params.get(
            "q",
            "",
        ).strip()[:100]

        empty = {
            "q": q,
            "posts": [],
            "members": [],
            "events": [],
            "opportunities": [],
            "shares": [],
        }

        if len(q) < 2:
            return Response(empty)

        ctx = {
            "request": request,
        }

        posts = Post.objects.select_related("author").filter(
            Q(title__icontains=q) |
            Q(body__icontains=q)
        )[:10]

        members = User.objects.filter(
            is_active=True,
            profile__is_public=True,
            username__icontains=q,
        ).select_related("profile")[:10]

        cutoff = timezone.now() - timedelta(days=7)

        events = Event.objects.filter(
            starts__gte=cutoff
        ).filter(
            Q(title__icontains=q) |
            Q(description__icontains=q) |
            Q(venue__icontains=q)
        )[:10]

        opps = Opportunity.objects.filter(
            deadline__gte=timezone.localdate()
        ).filter(
            Q(title__icontains=q) |
            Q(organisation__icontains=q) |
            Q(description__icontains=q)
        )[:10]

        shares = Share.objects.select_related("author").filter(
            Q(caption__icontains=q) |
            Q(alt_text__icontains=q) |
            Q(title__icontains=q) |
            Q(creator__icontains=q)
        )[:10]

        return Response({
            "q": q,

            "posts": PostSerializer(
                posts,
                many=True,
                context=ctx
            ).data,

            "members": [
                {
                    "username": user.username,
                    "bio": user.profile.bio,
                    "avatar": (
                        request.build_absolute_uri(
                            user.profile.avatar.url
                        )
                        if user.profile.avatar else None
                    ),
                }
                for user in members
            ],

            "events": EventSerializer(
                events,
                many=True,
                context=ctx
            ).data,

            "opportunities": OpportunitySerializer(
                opps,
                many=True,
                context=ctx
            ).data,

            "shares": ShareSerializer(
                shares,
                many=True,
                context=ctx
            ).data,
        })


# =========================================================
# CYCLE TRACKER
# =========================================================

class CycleViewSet(viewsets.ModelViewSet):
    """Private cycle tracker. Members only access their own records."""

    serializer_class = CycleEntrySerializer
    permission_classes = [permissions.IsAuthenticated]

    http_method_names = [
        "get",
        "post",
        "delete",
        "head",
        "options",
    ]

    def get_queryset(self):
        return CycleEntry.objects.filter(
            user=self.request.user
        )

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(
            data=request.data
        )

        serializer.is_valid(raise_exception=True)

        data = dict(serializer.validated_data)
        day = data.pop("date")

        entry, _ = CycleEntry.objects.update_or_create(
            user=request.user,
            date=day,
            defaults=data
        )

        return Response(
            self.get_serializer(entry).data,
            status=201
        )

    @action(
        detail=False,
        methods=["get", "post"],
        url_path="settings"
    )
    def usual_length(self, request):
        obj, _ = CycleSetting.objects.get_or_create(
            user=request.user
        )

        if request.method == "POST":
            value = request.data.get("usual_length")

            if value in (None, ""):
                obj.usual_length = None

            else:
                try:
                    number = int(value)

                except (TypeError, ValueError):
                    return Response(
                        {"detail": "Choose a number of days."},
                        status=400
                    )

                if not 21 <= number <= 35:
                    return Response(
                        {
                            "detail": (
                                "Choose a number between 21 and 35."
                            )
                        },
                        status=400
                    )

                obj.usual_length = number

            obj.save()

        return Response({
            "usual_length": obj.usual_length
        })

    @action(
        detail=False,
        methods=["delete"],
        url_path="all"
    )
    def erase_all(self, request):
        self.get_queryset().delete()

        CycleSetting.objects.filter(
            user=request.user
        ).delete()

        return Response(status=204)


# =========================================================
# GENERAL UTILITIES
# =========================================================

def whole_number(value, low, high):
    try:
        number = int(value)

    except (TypeError, ValueError):
        return None

    return number if low <= number <= high else None


# =========================================================
# DONATION CAMPAIGN
# =========================================================

class DonationCampaignView(APIView):
    """Public information about the active donation campaign."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        campaign = DonationCampaign.objects.filter(
            is_active=True
        ).order_by("created").first()

        if not campaign:
            return Response(
                {
                    "detail": (
                        "No active donation campaign is available."
                    )
                },
                status=404
            )

        serializer = DonationCampaignSerializer(campaign)

        return Response(serializer.data)


# =========================================================
# EVENTS
# =========================================================

class EventViewSet(viewsets.ReadOnlyModelViewSet):
    """Upcoming events and events from the previous seven days."""

    serializer_class = EventSerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        cutoff = timezone.now() - timedelta(days=7)

        qs = Event.objects.filter(
            starts__gte=cutoff
        )

        category = self.request.query_params.get("category")

        if category:
            qs = qs.filter(category=category)

        return qs

    @action(
        detail=True,
        methods=["post"],
        permission_classes=[permissions.IsAuthenticated]
    )
    def book(self, request, pk=None):
        qty = whole_number(
            request.data.get("quantity", 1),
            1,
            10
        )

        if qty is None:
            return Response(
                {"detail": "Choose between 1 and 10 tickets."},
                status=400
            )

        with transaction.atomic():
            event = Event.objects.select_for_update().get(
                pk=self.get_object().pk
            )

            if not event.is_internal:
                return Response(
                    {
                        "detail": (
                            "Tickets for this event are sold "
                            "by the organiser."
                        )
                    },
                    status=400
                )

            left = event.tickets_left()

            if left is not None and qty > left:
                msg = (
                    "Sorry, this event is sold out."
                    if left == 0
                    else f"Only {left} ticket(s) left."
                )

                return Response(
                    {"detail": msg},
                    status=400
                )

            booking = TicketBooking.objects.create(
                user=request.user,
                event=event,
                quantity=qty,
                amount=event.ticket_price * qty,
            )

        ctx = {
            "request": request,
        }

        return Response({
            "booking": TicketSerializer(
                booking
            ).data,

            "event": EventSerializer(
                event,
                context=ctx
            ).data,

        }, status=201)


# =========================================================
# MEMBER TICKETS
# =========================================================

class MyTicketsView(generics.ListAPIView):
    """A member can only see their own ticket bookings."""

    serializer_class = TicketSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return TicketBooking.objects.filter(
            user=self.request.user
        ).select_related("event")


# =========================================================
# PASSWORD RESET
# =========================================================

class PasswordResetRequestView(APIView):
    """Uses the same response whether or not an account exists."""

    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]

    def post(self, request):
        email = str(
            request.data.get("email", "")
        ).strip()

        user = (
            User.objects.filter(
                email__iexact=email,
                is_active=True
            ).first()
            if email else None
        )

        if user:
            uid = urlsafe_base64_encode(
                force_bytes(user.pk)
            )

            token = default_token_generator.make_token(user)

            link = (
                f"{settings.FRONTEND_URL}/reset-password/"
                f"{uid}/{token}"
            )

            try:
                send_mail(
                    "Reset your Her Space password",
                    (
                        f"Hi {user.username},\n\n"
                        "Use this link to choose a new password. "
                        "It works for one hour:\n\n"
                        f"{link}\n\n"
                        "If you didn’t ask for this, you can ignore "
                        "this email."
                    ),
                    settings.DEFAULT_FROM_EMAIL,
                    [user.email],
                )

            except OSError:
                pass

        return Response({
            "detail": (
                "If an account uses that email, "
                "a reset link is on its way."
            )
        })


class PasswordResetConfirmView(APIView):
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]

    def post(self, request):
        try:
            pk = urlsafe_base64_decode(
                str(request.data.get("uid", ""))
            ).decode()

            user = User.objects.get(
                pk=pk,
                is_active=True
            )

        except (
            ValueError,
            TypeError,
            OverflowError,
            User.DoesNotExist
        ):
            user = None

        token = str(
            request.data.get("token", "")
        )

        if not user or not default_token_generator.check_token(
            user,
            token
        ):
            return Response(
                {
                    "detail": (
                        "This link has expired or was already used."
                    )
                },
                status=400
            )

        password = str(
            request.data.get("password", "")
        )

        if len(password) < 8:
            return Response(
                {"detail": "Use at least 8 characters."},
                status=400
            )

        user.set_password(password)
        user.save()

        return Response({
            "detail": "Password changed."
        })


# =========================================================
# PUBLIC MEMBER PROFILE
# =========================================================

class PublicProfileView(APIView):
    """Only public stories and shares appear on a member's page."""

    permission_classes = [permissions.AllowAny]

    def get(self, request, username):
        user = User.objects.filter(
            username__iexact=username,
            is_active=True
        ).first()

        profile = (
            getattr(user, "profile", None)
            if user else None
        )

        if not user or not profile or not profile.is_public:
            return Response(
                {"detail": "We couldn’t find that member."},
                status=404
            )

        ctx = {
            "request": request,
        }

        posts = Post.objects.filter(
            author=user,
            is_anonymous=False
        ).select_related("author").annotate(
            me_too_count=Count("reactions", distinct=True),
            comment_total=Count("comments", distinct=True),
        )

        shares = Share.objects.filter(
            author=user,
            is_anonymous=False
        ).select_related("author").annotate(
            like_count=Count("likes", distinct=True),
        )

        return Response({
            "username": user.username,
            "bio": profile.bio,
            "joined": user.date_joined,

            "posts": PostSerializer(
                posts,
                many=True,
                context=ctx
            ).data,

            "shares": ShareSerializer(
                shares,
                many=True,
                context=ctx
            ).data,

            "avatar": (
                request.build_absolute_uri(profile.avatar.url)
                if profile.avatar else None
            ),
        })


# =========================================================
# AWARENESS ARTICLES
# =========================================================

class AwarenessViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AwarenessSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"

    def get_queryset(self):
        return AwarenessArticle.objects.filter(
            published=True
        )
