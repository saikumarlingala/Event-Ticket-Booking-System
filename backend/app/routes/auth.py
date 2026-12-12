"""Authentication API routes."""

from typing import Any
from fastapi import APIRouter, Depends, status
from pymongo.database import Database
from app.database import get_db
from app.dependencies.auth import get_current_user
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse, UserResponse
from app.services.auth_service import authenticate_user, register_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Register a new user account",
)
def register(
    payload: RegisterRequest,
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    """Create a new normal user account and return a JWT access token."""
    return register_user(db, payload, role="user")


@router.post(
    "/login",
    response_model=TokenResponse,
    summary="Log in with email and password",
)
def login(
    payload: LoginRequest,
    db: Database = Depends(get_db),
) -> dict[str, Any]:
    """Authenticate an existing user and return a JWT access token."""
    return authenticate_user(db, payload)


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Get the currently authenticated user profile",
)
def get_me(
    current_user: dict[str, Any] = Depends(get_current_user),
) -> dict[str, Any]:
    """Return profile information for the currently logged-in user."""
    return current_user
