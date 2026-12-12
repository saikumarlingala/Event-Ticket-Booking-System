"""Business-rule tests for authentication, events, bookings, and cancellations."""

from datetime import timedelta
import pytest
from fastapi import HTTPException
from app.models.common import utc_now
from app.schemas.auth import LoginRequest, RegisterRequest
from app.schemas.event import EventCreateRequest, EventUpdateRequest
from app.services.auth_service import authenticate_user, register_user
from app.services.booking_service import book_tickets, cancel_booking, get_user_bookings
from app.services.event_service import (
    add_seats_to_event,
    create_event,
    delete_event,
    list_events,
    search_events,
    update_event,
)
from tests.fake_db import FakeDatabase


def _future_dt(days: int = 5):
    return utc_now() + timedelta(days=days)


def _past_dt(days: int = 2):
    return utc_now() - timedelta(days=days)


def test_register_and_login_flow() -> None:
    """Users can register once and log in with valid credentials."""
    db = FakeDatabase()
    created = register_user(
        db,
        RegisterRequest(name="Alice", email="alice@example.com", password="secret123"),
    )
    assert created["user"]["role"] == "user"
    assert created["access_token"]

    with pytest.raises(HTTPException) as dup_exc:
        register_user(
            db,
            RegisterRequest(name="Alice 2", email="ALICE@example.com", password="secret123"),
        )
    assert dup_exc.value.status_code == 409

    logged_in = authenticate_user(
        db,
        LoginRequest(email="alice@example.com", password="secret123"),
    )
    assert logged_in["user"]["email"] == "alice@example.com"


def test_unique_event_code_enforced_on_create_and_update() -> None:
    """Duplicate event codes must be rejected cleanly."""
    db = FakeDatabase()
    e1 = create_event(
        db,
        EventCreateRequest(
            event_code="EVT-100",
            name="Rock Night",
            venue="Arena",
            category="concert",
            date_time=_future_dt(),
            ticket_price=50.0,
            seats_available=100,
        ),
    )
    e2 = create_event(
        db,
        EventCreateRequest(
            event_code="EVT-200",
            name="Tech Conf",
            venue="Convention Hall",
            category="conference",
            date_time=_future_dt(10),
            ticket_price=120.0,
            seats_available=50,
        ),
    )

    with pytest.raises(HTTPException) as dup_create:
        create_event(
            db,
            EventCreateRequest(
                event_code="evt-100",
                name="Duplicate",
                venue="Arena",
                category="concert",
                date_time=_future_dt(),
                ticket_price=25.0,
                seats_available=10,
            ),
        )
    assert dup_create.value.status_code == 409

    with pytest.raises(HTTPException) as dup_update:
        update_event(db, e2["id"], EventUpdateRequest(event_code=e1["event_code"]))
    assert dup_update.value.status_code == 409


def test_booking_preserves_price_prevents_oversell_and_past_events() -> None:
    """Bookings preserve unit price, enforce seat limits, and reject past events."""
    db = FakeDatabase()
    user = register_user(
        db,
        RegisterRequest(name="Bob", email="bob@example.com", password="secret123"),
    )["user"]

    upcoming = create_event(
        db,
        EventCreateRequest(
            event_code="CONF-1",
            name="AI Summit",
            venue="Main Hall",
            category="conference",
            date_time=_future_dt(),
            ticket_price=80.0,
            seats_available=3,
        ),
    )
    past = create_event(
        db,
        EventCreateRequest(
            event_code="OLD-1",
            name="Past Show",
            venue="Old Theatre",
            category="theatre",
            date_time=_past_dt(),
            ticket_price=40.0,
            seats_available=10,
        ),
    )

    # Past event booking must fail
    with pytest.raises(HTTPException) as past_exc:
        book_tickets(db, user["id"], past["id"], 1)
    assert past_exc.value.status_code == 400

    # Exceeding available seats must fail without changing seats
    with pytest.raises(HTTPException) as over_exc:
        book_tickets(db, user["id"], upcoming["id"], 4)
    assert over_exc.value.status_code == 400
    assert list_events(db)[0]["seats_available"] == 3

    # Valid booking deducts seats and freezes unit price
    booking = book_tickets(db, user["id"], upcoming["id"], 2)
    assert booking["tickets"] == 2
    assert booking["unit_price"] == 80.0
    assert booking["total_price"] == 160.0
    assert booking["status"] == "confirmed"
    assert list_events(db)[0]["seats_available"] == 1

    # Updating ticket price later does not alter existing booking total_price
    update_event(db, upcoming["id"], EventUpdateRequest(ticket_price=150.0))
    stored_bookings = get_user_bookings(db, user["id"])
    assert stored_bookings[0]["total_price"] == 160.0


def test_cancellation_owner_only_no_duplicate_and_restores_seats() -> None:
    """Only owner can cancel before start, once, and seats are restored."""
    db = FakeDatabase()
    owner = register_user(
        db,
        RegisterRequest(name="Owner", email="owner@example.com", password="secret123"),
    )["user"]
    other = register_user(
        db,
        RegisterRequest(name="Other", email="other@example.com", password="secret123"),
    )["user"]

    event = create_event(
        db,
        EventCreateRequest(
            event_code="SPORT-1",
            name="Championship",
            venue="Stadium",
            category="sports",
            date_time=_future_dt(),
            ticket_price=60.0,
            seats_available=5,
        ),
    )

    booking = book_tickets(db, owner["id"], event["id"], 3)
    assert search_events(db, name="Champion")[0]["seats_available"] == 2

    # Non-owner cannot cancel
    with pytest.raises(HTTPException) as forbidden_exc:
        cancel_booking(db, other["id"], booking["id"])
    assert forbidden_exc.value.status_code == 403

    # Owner cancels successfully and seats are restored
    cancelled = cancel_booking(db, owner["id"], booking["id"])
    assert cancelled["status"] == "cancelled"
    assert search_events(db, name="Champion")[0]["seats_available"] == 5

    # Duplicate cancellation rejected and seats do not inflate
    with pytest.raises(HTTPException) as dup_cancel:
        cancel_booking(db, owner["id"], booking["id"])
    assert dup_cancel.value.status_code == 400
    assert search_events(db, name="Champion")[0]["seats_available"] == 5

    # Admin can add seats and delete event
    updated = add_seats_to_event(db, event["id"], 15)
    assert updated["seats_available"] == 20
    delete_event(db, event["id"])
    assert list_events(db) == []


def test_ticket_validation_and_cancel_after_start() -> None:
    """Reject non-integer/non-positive ticket counts and disallow post-start cancellation."""
    from pydantic import ValidationError
    from app.models.booking import BOOKINGS_COLLECTION
    from app.schemas.booking import BookTicketsRequest

    for bad_val in (0, -2, 1.5, True):
        with pytest.raises(ValidationError):
            BookTicketsRequest(tickets=bad_val)

    db = FakeDatabase()
    user = register_user(
        db,
        RegisterRequest(name="Eve", email="eve@example.com", password="secret123"),
    )["user"]
    event = create_event(
        db,
        EventCreateRequest(
            event_code="LATE-1",
            name="Late Concert",
            venue="Hall",
            category="concert",
            date_time=_future_dt(),
            ticket_price=45.0,
            seats_available=10,
        ),
    )
    booking = book_tickets(db, user["id"], event["id"], 2)

    # Simulate the event having already started
    update_event(db, event["id"], EventUpdateRequest(date_time=_past_dt(1)))
    with pytest.raises(HTTPException) as late_cancel:
        cancel_booking(db, user["id"], booking["id"])
    assert late_cancel.value.status_code == 400
    stored = db[BOOKINGS_COLLECTION].find_one({})
    assert stored["status"] == "confirmed"


def test_event_search_filters() -> None:
    """Verify event search filters by name, venue, category, price, and date range."""
    db = FakeDatabase()
    create_event(
        db,
        EventCreateRequest(
            event_code="S-1",
            name="Jazz Evening",
            venue="Blue Note",
            category="concert",
            date_time=_future_dt(2),
            ticket_price=35.0,
            seats_available=20,
        ),
    )
    create_event(
        db,
        EventCreateRequest(
            event_code="S-2",
            name="Cloud Expo",
            venue="Tech Center",
            category="conference",
            date_time=_future_dt(15),
            ticket_price=199.0,
            seats_available=100,
        ),
    )

    assert len(search_events(db, category="concert")) == 1
    assert len(search_events(db, venue="tech")) == 1
    assert len(search_events(db, min_price=100.0, max_price=250.0)) == 1
    assert len(search_events(db, start_date=_future_dt(1), end_date=_future_dt(5))) == 1
