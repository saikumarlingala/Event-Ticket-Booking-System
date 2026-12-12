"""Event management, search, seat addition, and ticket booking routes."""

from datetime import datetime
from typing import Any, Optional
from fastapi import APIRouter, Depends, Query, Response, status
from pymongo.database import Database
from app.database import get_db
from app.dependencies.auth import get_current_user, require_admin
from app.schemas.booking import BookTicketsRequest, BookingResponse
from app.schemas.event import (
    AddSeatsRequest,
    EventCategory,
    EventCreateRequest,
    EventResponse,
    EventUpdateRequest,
)
from app.services.booking_service import book_tickets
from app.services.event_service import (
    add_seats_to_event,
    create_event,
    delete_event,
    get_event_by_id,
    list_events,
    search_events,
    update_event,
)

router = APIRouter(prefix="/events", tags=["Events"])


@router.post(
    "",
    response_model=EventResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Create a new event (Admin only)",
)
def create_new_event(
    payload: EventCreateRequest,
    _admin: dict[str, Any] = Depends(require_admin),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    """Add a new event with a unique event code."""
    return create_event(db, payload)


@router.get(
    "",
    response_model=list[EventResponse],
    summary="List upcoming events",
)
def get_upcoming_events(
    include_past: bool = Query(
        default=False,
        description="Include past events (only honored for admin users).",
    ),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return all upcoming events (or all events when requested by an admin)."""
    allow_past = include_past and current_user.get("role") == "admin"
    return list_events(db, include_past=allow_past)


@router.get(
    "/search",
    response_model=list[EventResponse],
    summary="Search and filter events",
)
def search_for_events(
    name: Optional[str] = Query(default=None),
    venue: Optional[str] = Query(default=None),
    category: Optional[EventCategory] = Query(default=None),
    start_date: Optional[datetime] = Query(default=None),
    end_date: Optional[datetime] = Query(default=None),
    min_price: Optional[float] = Query(default=None, ge=0),
    max_price: Optional[float] = Query(default=None, ge=0),
    include_past: bool = Query(default=False),
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> list[dict[str, Any]]:
    """Search upcoming events by name, venue, category, date range, or price range."""
    allow_past = include_past and current_user.get("role") == "admin"
    return search_events(
        db=db,
        name=name,
        venue=venue,
        category=category,
        start_date=start_date,
        end_date=end_date,
        min_price=min_price,
        max_price=max_price,
        include_past=allow_past,
    )


@router.get(
    "/{event_id}",
    response_model=EventResponse,
    summary="View event details",
)
def get_event_details(
    event_id: str,
    _user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    """Return full details for a single event."""
    return get_event_by_id(db, event_id)


@router.put(
    "/{event_id}",
    response_model=EventResponse,
    summary="Update event details (Admin only)",
)
def update_existing_event(
    event_id: str,
    payload: EventUpdateRequest,
    _admin: dict[str, Any] = Depends(require_admin),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    """Update an existing event's details."""
    return update_event(db, event_id, payload)


@router.delete(
    "/{event_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    summary="Delete an event (Admin only)",
)
def remove_event(
    event_id: str,
    _admin: dict[str, Any] = Depends(require_admin),
    db: Database = Depends(get_db),
) -> Response:
    """Delete an event from the system."""
    delete_event(db, event_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post(
    "/{event_id}/book",
    response_model=BookingResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Book tickets for an event",
)
def book_event_tickets(
    event_id: str,
    payload: BookTicketsRequest,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    """Atomically book tickets for an upcoming event for the logged-in user."""
    return book_tickets(
        db=db,
        user_id=str(current_user["id"]),
        event_id=event_id,
        tickets=payload.tickets,
    )


@router.post(
    "/{event_id}/add-seats",
    response_model=EventResponse,
    summary="Add seats to an event (Admin only)",
)
def add_event_seats(
    event_id: str,
    payload: AddSeatsRequest,
    _admin: dict[str, Any] = Depends(require_admin),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    """Increase seats available for an event."""
    return add_seats_to_event(db, event_id, payload.seats)
