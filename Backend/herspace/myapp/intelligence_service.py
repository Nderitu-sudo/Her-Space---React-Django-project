
import hashlib
import logging
import requests

from django.conf import settings
from django.utils import timezone

from .models import (
    Post,
    Opportunity,
    Event,
    UserIntelligenceProfile,
    IntelligenceEmbedding,
)

logger = logging.getLogger(__name__)


# --------------------------------------------------
# CONTENT MODELS
# --------------------------------------------------

CONTENT_MODELS = {
    "post": Post,
    "opportunity": Opportunity,
    "event": Event,
}


# --------------------------------------------------
# GET CONTENT OBJECT
# --------------------------------------------------

def get_content_instance(content_type, object_id):
    model = CONTENT_MODELS.get(content_type)

    if model is None:
        return None

    try:
        return model.objects.get(pk=object_id)
    except model.DoesNotExist:
        return None


# --------------------------------------------------
# CHECK POST AI CONSENT
# --------------------------------------------------

def post_has_ai_consent(post):
    """
    Community posts are only sent to the external
    embedding service when their author has opted in.
    """

    try:
        profile = UserIntelligenceProfile.objects.get(
            user_id=post.author_id
        )

        return profile.allow_ai_post_processing

    except UserIntelligenceProfile.DoesNotExist:
        return False


# --------------------------------------------------
# BUILD CONTENT TEXT
# --------------------------------------------------

def build_content_text(content_type, obj):

    if content_type == "post":
        parts = [
            getattr(obj, "title", ""),
            getattr(obj, "topic", ""),
            getattr(obj, "body", ""),
        ]

    elif content_type == "opportunity":
        parts = [
            getattr(obj, "title", ""),
            getattr(obj, "organisation", ""),
            getattr(obj, "type", ""),
            getattr(obj, "description", ""),
            getattr(obj, "location", ""),
        ]

    elif content_type == "event":
        parts = [
            getattr(obj, "title", ""),
            getattr(obj, "category", ""),
            getattr(obj, "description", ""),
            getattr(obj, "venue", ""),
        ]

    else:
        return ""

    return " ".join(
        str(value).strip()
        for value in parts
        if value
    ).strip()


# --------------------------------------------------
# OPENAI EMBEDDING REQUEST
# --------------------------------------------------

def get_embedding(text):

    api_key = getattr(settings, "OPENAI_API_KEY", "")

    if not api_key:
        raise ValueError(
            "OPENAI_API_KEY is missing from settings."
        )

    model = getattr(
        settings,
        "OPENAI_EMBEDDING_MODEL",
        "text-embedding-3-small",
    )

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

    result = response.json()

    return result["data"][0]["embedding"]


# --------------------------------------------------
# REMOVE CONTENT EMBEDDING
# --------------------------------------------------

def remove_content_embedding(content_type, object_id):

    IntelligenceEmbedding.objects.filter(
        content_type=content_type,
        object_id=object_id,
    ).delete()


# --------------------------------------------------
# INDEX CONTENT
# --------------------------------------------------

def index_content(content_type, object_id):

    obj = get_content_instance(
        content_type,
        object_id,
    )

    if obj is None:
        remove_content_embedding(content_type, object_id)
        return

    # Never externally process a community post
    # without the author's explicit consent.
    if content_type == "post" and not post_has_ai_consent(obj):
        remove_content_embedding(content_type, object_id)
        return

    content_text = build_content_text(
        content_type,
        obj,
    )

    if not content_text:
        remove_content_embedding(content_type, object_id)
        return

    content_hash = hashlib.sha256(
        content_text.encode("utf-8")
    ).hexdigest()

    embedding_record, created = (
        IntelligenceEmbedding.objects.get_or_create(
            content_type=content_type,
            object_id=object_id,
            defaults={
                "content_hash": "",
                "status": "pending",
            },
        )
    )

    # Avoid unnecessary OpenAI API requests
    # when the content has not changed.
    if (
        not created
        and embedding_record.content_hash == content_hash
        and embedding_record.status == "indexed"
        and embedding_record.embedding
    ):
        return

    embedding_record.status = "pending"
    embedding_record.last_error = ""
    embedding_record.save(
        update_fields=[
            "status",
            "last_error",
            "updated_at",
        ]
    )

    try:
        vector = get_embedding(content_text)

        embedding_record.embedding = vector
        embedding_record.content_hash = content_hash
        embedding_record.status = "indexed"
        embedding_record.last_error = ""
        embedding_record.indexed_at = timezone.now()

        embedding_record.save(
            update_fields=[
                "embedding",
                "content_hash",
                "status",
                "last_error",
                "indexed_at",
                "updated_at",
            ]
        )

    except Exception as error:
        logger.exception(
            "Failed to index %s #%s",
            content_type,
            object_id,
        )

        embedding_record.status = "failed"
        embedding_record.last_error = str(error)[:2000]

        embedding_record.save(
            update_fields=[
                "status",
                "last_error",
                "updated_at",
            ]
        )


# --------------------------------------------------
# REINDEX A MEMBER'S POSTS
# --------------------------------------------------

def reindex_member_posts(user_id):

    posts = Post.objects.filter(
        author_id=user_id
    ).only("id")

    for post in posts:
        index_content("post", post.id)
