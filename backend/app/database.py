"""MongoDB Atlas connection manager and database dependency."""

from datetime import timezone
from typing import Optional
from bson.codec_options import CodecOptions
from fastapi import HTTPException, status
from pymongo import ASCENDING, DESCENDING, MongoClient
from pymongo.database import Database
from pymongo.errors import PyMongoError
from app.config import get_settings

UTC_CODEC_OPTIONS = CodecOptions(tz_aware=True, tzinfo=timezone.utc)

_client: Optional[MongoClient] = None
_indexes_initialized: bool = False


def get_mongo_client() -> MongoClient:
    """Return a singleton PyMongo client configured from environment settings."""
    global _client
    if _client is None:
        settings = get_settings()
        if not settings.mongodb_uri:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="MONGODB_URI is not configured. Set it in backend/.env.",
            )
        _client = MongoClient(
            settings.mongodb_uri,
            serverSelectionTimeoutMS=5000,
            tz_aware=True,
            tzinfo=timezone.utc,
        )
    return _client


def ensure_indexes(db: Database) -> None:
    """Create required unique and lookup indexes idempotently."""
    global _indexes_initialized
    if _indexes_initialized:
        return

    db["users"].create_index([("email", ASCENDING)], unique=True, name="uniq_user_email")
    db["events"].create_index([("event_code", ASCENDING)], unique=True, name="uniq_event_code")
    db["events"].create_index([("date_time", ASCENDING)], name="idx_event_date_time")
    db["bookings"].create_index(
        [("user_id", ASCENDING), ("booked_at", DESCENDING)],
        name="idx_booking_user_date",
    )
    db["bookings"].create_index([("event_id", ASCENDING)], name="idx_booking_event")
    _indexes_initialized = True


def get_db() -> Database:
    """FastAPI dependency returning the configured MongoDB database."""
    settings = get_settings()
    try:
        client = get_mongo_client()
        db = client.get_database(settings.mongodb_db_name, codec_options=UTC_CODEC_OPTIONS)
        ensure_indexes(db)
        return db
    except HTTPException:
        raise
    except PyMongoError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Database connection error: {exc}",
        ) from exc


def close_mongo_client() -> None:
    """Close the MongoDB client cleanly on application shutdown."""
    global _client, _indexes_initialized
    if _client is not None:
        _client.close()
        _client = None
        _indexes_initialized = False
