"""Shared datetime and MongoDB document utilities."""

from datetime import datetime, timezone
from typing import Any


def utc_now() -> datetime:
    """Return the current timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


def ensure_utc(dt: datetime) -> datetime:
    """Normalize a naive or offset-aware datetime into UTC."""
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def serialize_id(value: Any) -> str:
    """Convert a MongoDB ObjectId or string ID to string."""
    return str(value)
