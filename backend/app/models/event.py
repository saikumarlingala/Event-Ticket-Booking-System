"""Event document helpers and serialization."""

from typing import Any
from app.models.common import ensure_utc, serialize_id

EVENTS_COLLECTION = "events"


def event_doc_to_dict(doc: dict[str, Any]) -> dict[str, Any]:
    """Serialize a MongoDB event document into an API-ready dictionary."""
    return {
        "id": serialize_id(doc["_id"]),
        "event_code": doc["event_code"],
        "name": doc["name"],
        "venue": doc["venue"],
        "category": doc["category"],
        "date_time": ensure_utc(doc["date_time"]),
        "ticket_price": float(doc["ticket_price"]),
        "seats_available": int(doc["seats_available"]),
        "created_at": ensure_utc(doc["created_at"]),
        "updated_at": ensure_utc(doc["updated_at"]),
    }
