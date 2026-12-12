"""Tests for the FastAPI health-check endpoint and route registration."""

from app.main import app
from app.routes.health import health_check


def test_health_check_returns_ok() -> None:
    """Verify health_check returns expected status and metadata."""
    result = health_check()
    assert result.status == "ok"
    assert result.service == "Event Ticket Booking System API"
    assert result.timestamp


def test_api_routes_registered() -> None:
    """Verify all required assessment endpoints are registered on the FastAPI app."""
    route_paths = set(app.openapi()["paths"].keys())
    expected_paths = {
        "/api/health",
        "/api/auth/register",
        "/api/auth/login",
        "/api/auth/me",
        "/api/events",
        "/api/events/search",
        "/api/events/{event_id}",
        "/api/events/{event_id}/book",
        "/api/events/{event_id}/add-seats",
        "/api/bookings/me",
        "/api/bookings/{booking_id}/cancel",
    }
    assert expected_paths.issubset(route_paths)
