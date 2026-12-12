"""Booking document helpers and serialization."""

from typing import Any
from app.models.common import ensure_utc, serialize_id, utc_now

BOOKINGS_COLLECTION = "bookings"


def booking_doc_to_dict(doc: dict[str, Any]) -> dict[str, Any]:
    """Serialize a MongoDB booking document into an API-ready dictionary."""
    event_date_time = ensure_utc(doc["event_date_time"])
    can_cancel = doc["status"] == "confirmed" and event_date_time > utc_now()
    cancelled_at = ensure_utc(doc["cancelled_at"]) if doc.get("cancelled_at") else None

    return {
        "id": serialize_id(doc["_id"]),
        "user_id": serialize_id(doc["user_id"]),
        "event_id": serialize_id(doc["event_id"]),
        "event_code": doc["event_code"],
        "event_name": doc["event_name"],
        "event_venue": doc["event_venue"],
        "event_date_time": event_date_time,
        "tickets": int(doc["tickets"]),
        "unit_price": float(doc["unit_price"]),
        "total_price": float(doc["total_price"]),
        "booked_at": ensure_utc(doc["booked_at"]),
        "cancelled_at": cancelled_at,
        "status": doc["status"],
        "can_cancel": can_cancel,
    }
