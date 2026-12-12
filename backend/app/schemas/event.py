"""Pydantic schemas for events and seat management."""

from datetime import datetime
from typing import Annotated, Literal, Optional
from pydantic import BaseModel, Field, StrictInt, field_validator

EventCategory = Literal["concert", "conference", "sports", "theatre", "other"]
PositiveStrictInt = Annotated[StrictInt, Field(ge=1)]
NonNegativeStrictInt = Annotated[StrictInt, Field(ge=0)]


def _normalize_non_empty(value: str, field_name: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be blank.")
    return cleaned


class EventCreateRequest(BaseModel):
    """Payload for creating a new event (Admin only)."""

    event_code: str = Field(..., min_length=2, max_length=40)
    name: str = Field(..., min_length=2, max_length=150)
    venue: str = Field(..., min_length=2, max_length=150)
    category: EventCategory
    date_time: datetime
    ticket_price: float = Field(..., ge=0)
    seats_available: NonNegativeStrictInt

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: str) -> str:
        """Normalize event codes to trimmed uppercase for consistent uniqueness."""
        return _normalize_non_empty(value, "event_code").upper()

    @field_validator("name", "venue")
    @classmethod
    def normalize_text_fields(cls, value: str, info) -> str:
        """Trim text fields and reject empty strings."""
        return _normalize_non_empty(value, info.field_name)


class EventUpdateRequest(BaseModel):
    """Payload for updating an existing event (Admin only)."""

    event_code: Optional[str] = Field(default=None, min_length=2, max_length=40)
    name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    venue: Optional[str] = Field(default=None, min_length=2, max_length=150)
    category: Optional[EventCategory] = None
    date_time: Optional[datetime] = None
    ticket_price: Optional[float] = Field(default=None, ge=0)
    seats_available: Optional[NonNegativeStrictInt] = None

    @field_validator("event_code")
    @classmethod
    def normalize_event_code(cls, value: Optional[str]) -> Optional[str]:
        """Normalize optional event_code updates."""
        if value is None:
            return None
        return _normalize_non_empty(value, "event_code").upper()

    @field_validator("name", "venue")
    @classmethod
    def normalize_text_fields(cls, value: Optional[str], info) -> Optional[str]:
        """Trim optional text updates."""
        if value is None:
            return None
        return _normalize_non_empty(value, info.field_name)


class AddSeatsRequest(BaseModel):
    """Payload for adding seats to an event (Admin only)."""

    seats: PositiveStrictInt


class EventResponse(BaseModel):
    """Public event response schema."""

    id: str
    event_code: str
    name: str
    venue: str
    category: EventCategory
    date_time: datetime
    ticket_price: float
    seats_available: int
    created_at: datetime
    updated_at: datetime
