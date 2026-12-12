"""Authentication and user account business logic."""

from typing import Any
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import HTTPException, status
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError
from app.models.common import utc_now
from app.models.user import USERS_COLLECTION, user_doc_to_dict
from app.schemas.auth import LoginRequest, RegisterRequest
from app.services.security import create_access_token, hash_password, verify_password


def register_user(db: Database, payload: RegisterRequest, role: str = "user") -> dict[str, Any]:
    """Register a new user and return an access token with user details."""
    normalized_email = payload.email.strip().lower()
    users = db[USERS_COLLECTION]

    if users.find_one({"email": normalized_email}):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    now = utc_now()
    user_doc = {
        "name": payload.name,
        "email": normalized_email,
        "password_hash": hash_password(payload.password),
        "role": role,
        "created_at": now,
    }

    try:
        result = users.insert_one(user_doc)
    except DuplicateKeyError as exc:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        ) from exc

    user_doc["_id"] = result.inserted_id
    user_data = user_doc_to_dict(user_doc)
    token = create_access_token(
        user_id=user_data["id"],
        email=user_data["email"],
        role=user_data["role"],
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_data,
    }


def authenticate_user(db: Database, payload: LoginRequest) -> dict[str, Any]:
    """Verify credentials and return a JWT access token with user details."""
    normalized_email = payload.email.strip().lower()
    user_doc = db[USERS_COLLECTION].find_one({"email": normalized_email})

    if not user_doc or not verify_password(payload.password, user_doc["password_hash"]):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user_data = user_doc_to_dict(user_doc)
    token = create_access_token(
        user_id=user_data["id"],
        email=user_data["email"],
        role=user_data["role"],
    )
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": user_data,
    }


def get_user_by_id(db: Database, user_id: str) -> dict[str, Any]:
    """Fetch a user by ID or raise 401/404 if missing."""
    try:
        object_id = ObjectId(user_id)
    except InvalidId as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid user identifier in token.",
        ) from exc

    user_doc = db[USERS_COLLECTION].find_one({"_id": object_id})
    if not user_doc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account no longer exists.",
        )
    return user_doc_to_dict(user_doc)
