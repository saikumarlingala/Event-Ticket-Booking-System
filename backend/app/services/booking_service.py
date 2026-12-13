"""Ticket booking and cancellation business logic with atomic seat updates."""

from typing import Any
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException, status
from pymongo import DESCENDING, ReturnDocument
from pymongo.database import Database
from app.models.booking import BOOKINGS_COLLECTION, booking_doc_to_dict
from app.models.common import ensure_utc, utc_now
from app.models.event import EVENTS_COLLECTION
from app.services.event_service import parse_event_object_id


def _parse_booking_object_id(booking_id: str) -> ObjectId:
    try:
        return ObjectId(booking_id)
    except InvalidId as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid booking ID format.",
        ) from exc


def _raise_unavailable_booking_error(event_doc: dict[str, Any] | None, now) -> None:
    """Raise a clear HTTP error explaining why a booking could not proceed."""
    if not event_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    if ensure_utc(event_doc["date_time"]) <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot book tickets for an event that has already started or passed.",
        )
    seats_left = int(event_doc["seats_available"])
    if seats_left <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No seats available. This event is sold out.",
        )
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail=f"Only {seats_left} ticket(s) remaining. Please adjust your quantity.",
    )


def book_tickets(
    db: Database,
    user_id: str,
    event_id: str,
    tickets: int,
) -> dict[str, Any]:
    """Atomically reserve tickets for an upcoming event and store a booking record."""
    if tickets < 1:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Ticket quantity must be at least 1.",
        )

    event_oid = parse_event_object_id(event_id)
    events = db[EVENTS_COLLECTION]
    now = utc_now()

    # Pre-check gives clear domain errors before attempting atomic reservation.
    existing_event = events.find_one({"_id": event_oid})
    if (
        not existing_event
        or ensure_utc(existing_event["date_time"]) <= now
        or int(existing_event["seats_available"]) < tickets
    ):
        _raise_unavailable_booking_error(existing_event, now)

    # Atomic guard prevents concurrent bookings from overselling seats.
    updated_event = events.find_one_and_update(
        {
            "_id": event_oid,
            "date_time": {"$gt": now},
            "seats_available": {"$gte": tickets},
        },
        {
            "$inc": {"seats_available": -tickets},
            "$set": {"updated_at": now},
        },
        return_document=ReturnDocument.AFTER,
    )

    if not updated_event:
        latest_event = events.find_one({"_id": event_oid})
        _raise_unavailable_booking_error(latest_event, utc_now())

    unit_price = float(updated_event["ticket_price"])
    total_price = round(unit_price * tickets, 2)

    booking_doc = {
        "user_id": user_id,
        "event_id": str(updated_event["_id"]),
        "event_code": updated_event["event_code"],
        "event_name": updated_event["name"],
        "event_venue": updated_event["venue"],
        "event_date_time": ensure_utc(updated_event["date_time"]),
        "tickets": int(tickets),
        "unit_price": unit_price,
        "total_price": total_price,
        "booked_at": now,
        "cancelled_at": None,
        "status": "confirmed",
    }

    try:
        result = db[BOOKINGS_COLLECTION].insert_one(booking_doc)
    except Exception:
        # Compensate seat decrement if persisting the booking record fails.
        events.update_one(
            {"_id": event_oid},
            {"$inc": {"seats_available": tickets}, "$set": {"updated_at": utc_now()}},
        )
        raise

    booking_doc["_id"] = result.inserted_id
    return booking_doc_to_dict(booking_doc)


def get_user_bookings(db: Database, user_id: str) -> list[dict[str, Any]]:
    """Return all bookings owned by the authenticated user, newest first."""
    cursor = (
        db[BOOKINGS_COLLECTION]
        .find({"user_id": user_id})
        .sort("booked_at", DESCENDING)
    )
    return [booking_doc_to_dict(doc) for doc in cursor]


def cancel_booking(db: Database, user_id: str, booking_id: str) -> dict[str, Any]:
    """Atomically cancel an eligible booking and restore its seats to the event."""
    booking_oid = _parse_booking_object_id(booking_id)
    bookings = db[BOOKINGS_COLLECTION]
    events = db[EVENTS_COLLECTION]

    booking = bookings.find_one({"_id": booking_oid})
    if not booking:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Booking not found.",
        )

    if str(booking["user_id"]) != user_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the user who made a booking can cancel it.",
        )

    if booking["status"] == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking has already been cancelled.",
        )

    now = utc_now()
    event_date_time = ensure_utc(booking["event_date_time"])
    event_oid = ObjectId(str(booking["event_id"]))
    live_event = events.find_one({"_id": event_oid})
    if live_event:
        event_date_time = ensure_utc(live_event["date_time"])

    if event_date_time <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel a booking after the event has started.",
        )

    # Atomic status transition prevents duplicate concurrent cancellations from double-restoring seats.
    cancelled_booking = bookings.find_one_and_update(
        {
            "_id": booking_oid,
            "user_id": user_id,
            "status": "confirmed",
        },
        {
            "$set": {
                "status": "cancelled",
                "cancelled_at": now,
            }
        },
        return_document=ReturnDocument.AFTER,
    )

    if not cancelled_booking:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Booking has already been cancelled.",
        )

    events.update_one(
        {"_id": event_oid},
        {
            "$inc": {"seats_available": int(cancelled_booking["tickets"])},
            "$set": {"updated_at": now},
        },
    )

    return booking_doc_to_dict(cancelled_booking)
