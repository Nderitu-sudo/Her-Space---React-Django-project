
from django.db import transaction
from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver

from .models import (
    Post,
    Opportunity,
    Event,
    UserIntelligenceProfile,
    IntelligenceEmbedding,
)

from .intelligence_service import (
    index_content,
    remove_content_embedding,
    reindex_member_posts,
)


# --------------------------------------------------
# Automatically index new and updated content
# --------------------------------------------------

@receiver(post_save, sender=Post)
def index_post(sender, instance, **kwargs):
    post_id = instance.pk

    transaction.on_commit(
        lambda: index_content("post", post_id)
    )


@receiver(post_save, sender=Opportunity)
def index_opportunity(sender, instance, **kwargs):
    opportunity_id = instance.pk

    transaction.on_commit(
        lambda: index_content("opportunity", opportunity_id)
    )


@receiver(post_save, sender=Event)
def index_event(sender, instance, **kwargs):
    event_id = instance.pk

    transaction.on_commit(
        lambda: index_content("event", event_id)
    )


# --------------------------------------------------
# Remove embeddings when content is deleted
# --------------------------------------------------

@receiver(post_delete, sender=Post)
def delete_post_embedding(sender, instance, **kwargs):
    post_id = instance.pk

    transaction.on_commit(
        lambda: remove_content_embedding("post", post_id)
    )


@receiver(post_delete, sender=Opportunity)
def delete_opportunity_embedding(sender, instance, **kwargs):
    opportunity_id = instance.pk

    transaction.on_commit(
        lambda: remove_content_embedding("opportunity", opportunity_id)
    )


@receiver(post_delete, sender=Event)
def delete_event_embedding(sender, instance, **kwargs):
    event_id = instance.pk

    transaction.on_commit(
        lambda: remove_content_embedding("event", event_id)
    )


# --------------------------------------------------
# Re-evaluate posts when a member's AI consent changes
# --------------------------------------------------

@receiver(post_save, sender=UserIntelligenceProfile)
def update_member_post_indexing(sender, instance, **kwargs):
    user_id = instance.user_id

    transaction.on_commit(
        lambda: reindex_member_posts(user_id)
    )
