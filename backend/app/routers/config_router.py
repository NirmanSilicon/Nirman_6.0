"""Read-only configuration router exposing constants.json assumptions."""

from typing import Any

from fastapi import APIRouter

from app.config import get_constants_config

router = APIRouter(tags=["config"])


@router.get("/config")
async def get_constants() -> dict[str, Any]:
    """Return the placeholder assumptions configuration (read-only)."""
    return get_constants_config()
