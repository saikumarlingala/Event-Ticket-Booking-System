"""Event management, search, and seat administration business logic."""

from datetime import datetime
import re
from typing import Any, Optional
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException, status
from pymongo import ASCENDING, ReturnDocument
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError
from app.models.common import ensure_utc, utc_now
from app.models.event import EVENTS_COLLECTION, event_doc_to_dict
from app.schemas.event import EventCreateRequest, EventUpdateRequest


def parse_event_object_id(event_id: str) -> ObjectId:
    """Validate and convert an event ID string to a MongoDB ObjectId."""
    try:
        return ObjectId(event_id)
    except InvalidId as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid event ID format.",
        ) from exc


def create_event(db: Database, payload: EventCreateRequest) -> dict[str, Any]:
    """Create a new event with a unique event code."""
    events = db[EVENTS_COLLECTION]
    if events.find_one({"event_code": payload.event_code}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An event with code '{payload.event_code}' already exists.",
        )

    now = utc_now()
    event_doc = {
        "event_code": payload.event_code,
        "name": payload.name,
        "venue": payload.venue,
        "category": payload.category,
        "date_time": ensure_utc(payload.date_time),
        "ticket_price": float(payload.ticket_price),
        "seats_available": int(payload.seats_available),
        "created_at": now,
        "updated_at": now,
    }

    try:
        result = events.insert_one(event_doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"An event with code '{payload.event_code}' already exists.",
        ) from exc

    event_doc["_id"] = result.inserted_id
    return event_doc_to_dict(event_doc)


def list_events(db: Database, include_past: bool = False) -> list[dict[str, Any]]:
    """List upcoming events (or all events when include_past=True for admins)."""
    query: dict[str, Any] = {}
    if not include_past:
        query["date_time"] = {"$gt": utc_now()}

    cursor = db[EVENTS_COLLECTION].find(query).sort("date_time", ASCENDING)
    return [event_doc_to_dict(doc) for doc in cursor]


def search_events(
    db: Database,
    name: Optional[str] = None,
    venue: Optional[str] = None,
    category: Optional[str] = None,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    include_past: bool = False,
) -> list[dict[str, Any]]:
    """Search events by name, venue, category, date range, and price range."""
    if min_price is not None and max_price is not None and min_price > max_price:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="min_price cannot be greater than max_price.",
        )
    if start_date is not None and end_date is not None and ensure_utc(start_date) > ensure_utc(end_date):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="start_date cannot be later than end_date.",
        )

    query: dict[str, Any] = {}

    if name and name.strip():
        query["name"] = {"$regex": re.escape(name.strip()), "$options": "i"}
    if venue and venue.strip():
        query["venue"] = {"$regex": re.escape(venue.strip()), "$options": "i"}
    if category and category.strip():
        query["category"] = category.strip().lower()

    date_filter: dict[str, Any] = {}
    if not include_past:
        date_filter["$gt"] = utc_now()
    if start_date is not None:
        normalized_start = ensure_utc(start_date)
        if "$gt" in date_filter:
            # Keep the stricter lower bound so past events are still excluded unless include_past=True.
            if normalized_start > date_filter["$gt"]:
                del date_filter["$gt"]
                date_filter["$gte"] = normalized_start
        else:
            date_filter["$gte"] = normalized_start
    if end_date is not None:
        date_filter["$lte"] = ensure_utc(end_date)
    if date_filter:
        query["date_time"] = date_filter

    price_filter: dict[str, Any] = {}
    if min_price is not None:
        price_filter["$gte"] = float(min_price)
    if max_price is not None:
        price_filter["$lte"] = float(max_price)
    if price_filter:
        query["ticket_price"] = price_filter

    cursor = db[EVENTS_COLLECTION].find(query).sort("date_time", ASCENDING)
    return [event_doc_to_dict(doc) for doc in cursor]


def get_event_by_id(db: Database, event_id: str) -> dict[str, Any]:
    """Retrieve a single event by ID or raise 404."""
    object_id = parse_event_object_id(event_id)
    doc = db[EVENTS_COLLECTION].find_one({"_id": object_id})
    if not doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    return event_doc_to_dict(doc)


def update_event(db: Database, event_id: str, payload: EventUpdateRequest) -> dict[str, Any]:
    """Update an existing event while enforcing unique event_code constraints."""
    object_id = parse_event_object_id(event_id)
    events = db[EVENTS_COLLECTION]

    updates = payload.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No fields provided for update.",
        )

    if "event_code" in updates:
        duplicate = events.find_one(
            {"event_code": updates["event_code"], "_id": {"$ne": object_id}}
        )
        if duplicate:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"An event with code '{updates['event_code']}' already exists.",
            )

    if "date_time" in updates and updates["date_time"] is not None:
        updates["date_time"] = ensure_utc(updates["date_time"])
    if "ticket_price" in updates and updates["ticket_price"] is not None:
        updates["ticket_price"] = float(updates["ticket_price"])
    if "seats_available" in updates and updates["seats_available"] is not None:
        updates["seats_available"] = int(updates["seats_available"])

    updates["updated_at"] = utc_now()

    try:
        updated_doc = events.find_one_and_update(
            {"_id": object_id},
            {"$set": updates},
            return_document=ReturnDocument.AFTER,
        )
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An event with this event code already exists.",
        ) from exc

    if not updated_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    return event_doc_to_dict(updated_doc)


def delete_event(db: Database, event_id: str) -> None:
    """Delete an event by ID or raise 404 if not found."""
    object_id = parse_event_object_id(event_id)
    result = db[EVENTS_COLLECTION].delete_one({"_id": object_id})
    if result.deleted_count == 0:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )


def add_seats_to_event(db: Database, event_id: str, seats: int) -> dict[str, Any]:
    """Atomically add seats to an existing event."""
    object_id = parse_event_object_id(event_id)
    updated_doc = db[EVENTS_COLLECTION].find_one_and_update(
        {"_id": object_id},
        {
            "$inc": {"seats_available": int(seats)},
            "$set": {"updated_at": utc_now()},
        },
        return_document=ReturnDocument.AFTER,
    )
    if not updated_doc:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found.",
        )
    return event_doc_to_dict(updated_doc)
