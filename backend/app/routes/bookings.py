"""User booking history and cancellation API routes."""

from typing import Any
from fastapi import APIRouter, Depends
from pymongo.database import Database
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.schemas.booking import BookingResponse
from app.services.booking_service import cancel_booking, get_user_bookings

router = APIRouter(prefix="/bookings", tags=["Bookings"])


@router.get(
    "/me",
    response_model=list[BookingResponse],
    summary="View the logged-in user's bookings",
)
def list_my_bookings(
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> list[dict[str, Any]]:
    """Return all bookings made by the currently authenticated user."""
    return get_user_bookings(db, str(current_user["id"]))


@router.post(
    "/{booking_id}/cancel",
    response_model=BookingResponse,
    summary="Cancel a booking owned by the logged-in user",
)
def cancel_my_booking(
    booking_id: str,
    current_user: dict[str, Any] = Depends(get_current_user),
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    """Cancel a confirmed booking before the event starts and restore its seats."""
    return cancel_booking(db, str(current_user["id"]), booking_id)
