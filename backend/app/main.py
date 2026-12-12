"""FastAPI application entry point."""

from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import get_settings
from app.database import close_mongo_client
from app.routes.auth import router as auth_router
from app.routes.bookings import router as bookings_router
from app.routes.events import router as events_router
from app.routes.health import router as health_router


@asynccontextmanager
async def lifespan(_app: FastAPI):
    """Manage application startup and clean database shutdown."""
    yield
    close_mongo_client()


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    settings = get_settings()

    application = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        debug=settings.debug,
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    application.include_router(health_router, prefix="/api")
    application.include_router(auth_router, prefix="/api")
    application.include_router(events_router, prefix="/api")
    application.include_router(bookings_router, prefix="/api")

    @application.get("/", tags=["Root"])
    def root() -> dict[str, str]:
        """Root endpoint returning basic API metadata."""
        return {"message": f"{settings.app_name} is running", "health": "/api/health"}

    return application


app = create_app()
