"""User document helpers and serialization."""

from typing import Any
from app.models.common import ensure_utc, serialize_id

USERS_COLLECTION = "users"


def user_doc_to_dict(doc: dict[str, Any]) -> dict[str, Any]:
    """Serialize a MongoDB user document into a safe public dictionary."""
    return {
        "id": serialize_id(doc["_id"]),
        "name": doc["name"],
        "email": doc["email"],
        "role": doc["role"],
        "created_at": ensure_utc(doc["created_at"]),
    }
