"""Health-check API routes."""

from datetime import datetime, timezone
from fastapi import APIRouter
from app.config import get_settings
from app.schemas.health import HealthCheckResponse

router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", response_model=HealthCheckResponse, summary="Check API health")
def health_check() -> HealthCheckResponse:
    """Return service health status and current UTC timestamp."""
    settings = get_settings()
    return HealthCheckResponse(
        status="ok",
        service=settings.app_name,
        environment=settings.app_env,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
