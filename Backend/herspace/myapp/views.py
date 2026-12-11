
from datetime import timedelta

from django.db import transaction
from django.db.models import Count, Q
from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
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
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import (
    Profile,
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
    CycleSetting,
    EventSerializer,
    TicketSerializer,
    ProfileSerializer,
    AwarenessSerializer,
    DonationCampaignSerializer,
)


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [permissions.AllowAny]


class LoginView(TokenObtainPairView):
    serializer_class = EmailTokenSerializer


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


class IsOwnerOrReadOnly(permissions.BasePermission):
    """Only the author can edit or delete their own content."""

    def has_object_permission(self, request, view, obj):
        if view.action in ("update", "partial_update", "destroy"):
            return obj.author_id == request.user.id

        return True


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


class ContactView(generics.CreateAPIView):
    serializer_class = ContactSerializer
    permission_classes = [permissions.AllowAny]
    throttle_classes = [AnonRateThrottle]


class OpportunityViewSet(viewsets.ReadOnlyModelViewSet):
    """Public list of opportunities that haven't closed."""

    serializer_class = OpportunitySerializer
    permission_classes = [permissions.AllowAny]

    def get_queryset(self):
        return Opportunity.objects.filter(
            deadline__gte=timezone.localdate()
        )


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


class SearchView(APIView):
    """Search stories, members, events, opportunities and shares."""

    permission_classes = [permissions.AllowAny]

    def get(self, request):
        q = request.query_params.get("q", "").strip()[:100]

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

        ctx = {"request": request}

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
                    "username": u.username,
                    "bio": u.profile.bio,
                    "avatar": (
                        request.build_absolute_uri(
                            u.profile.avatar.url
                        )
                        if u.profile.avatar else None
                    ),
                }
                for u in members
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
                    n = int(value)
                except (TypeError, ValueError):
                    return Response(
                        {"detail": "Choose a number of days."},
                        status=400
                    )

                if not 21 <= n <= 35:
                    return Response(
                        {"detail": "Choose a number between 21 and 35."},
                        status=400
                    )

                obj.usual_length = n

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


def whole_number(value, low, high):
    try:
        n = int(value)
    except (TypeError, ValueError):
        return None

    return n if low <= n <= high else None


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

        ctx = {"request": request}

        return Response({
            "booking": TicketSerializer(booking).data,
            "event": EventSerializer(
                event,
                context=ctx
            ).data,
        }, status=201)


class MyTicketsView(generics.ListAPIView):
    """A member can only see their own ticket bookings."""

    serializer_class = TicketSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return TicketBooking.objects.filter(
            user=self.request.user
        ).select_related("event")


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

        token = str(request.data.get("token", ""))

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

        ctx = {"request": request}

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


class AwarenessViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = AwarenessSerializer
    permission_classes = [permissions.AllowAny]
    lookup_field = "slug"

    def get_queryset(self):
        return AwarenessArticle.objects.filter(
            published=True
        )
