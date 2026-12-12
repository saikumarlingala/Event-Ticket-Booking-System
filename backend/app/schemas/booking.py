"""Pydantic schemas for ticket bookings and cancellations."""

from datetime import datetime
from typing import Annotated, Literal, Optional
from pydantic import BaseModel, Field, StrictInt

BookingStatus = Literal["confirmed", "cancelled"]
PositiveStrictInt = Annotated[StrictInt, Field(ge=1)]


class BookTicketsRequest(BaseModel):
    """Payload for booking tickets on an event."""

    tickets: PositiveStrictInt


class BookingResponse(BaseModel):
    """Booking record returned to the owning user."""

    id: str
    user_id: str
    event_id: str
    event_code: str
    event_name: str
    event_venue: str
    event_date_time: datetime
    tickets: int
    unit_price: float
    total_price: float
    booked_at: datetime
    cancelled_at: Optional[datetime] = None
    status: BookingStatus
    can_cancel: bool
