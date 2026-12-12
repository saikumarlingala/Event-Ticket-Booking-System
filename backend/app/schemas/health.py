"""Pydantic schema for API health-check responses."""

from pydantic import BaseModel


class HealthCheckResponse(BaseModel):
    """Response model for the health-check endpoint."""

    status: str
    service: str
    environment: str
    timestamp: str
