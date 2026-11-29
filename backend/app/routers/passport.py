"""Digital Shipment Passport and stacking plan router."""

from fastapi import APIRouter

from app.config import get_constants_config, merge_overrides
from app.farm_schemas import (
    PassportRequest,
    PassportResponse,
    StackingRequest,
    StackingResponse,
)
from app.services.passport import generate_passport
from app.services.stacking import compute_stacking_plan

router = APIRouter(prefix="/passport", tags=["passport"])


@router.post("", response_model=PassportResponse)
async def create_passport(request: PassportRequest) -> PassportResponse:
    """Generate a Digital Shipment Passport with lot status, temperature check, and WhatsApp snippet."""
    base_config = get_constants_config()
    config = merge_overrides(base_config, request.overrides)

    crates = [c.model_dump() for c in request.crates] if request.crates else None
    destination = request.destination_market.model_dump()

    result = generate_passport(
        farmer_name=request.farmer_name,
        destination_market=destination,
        quantities_kg=request.quantities_kg,
        ambient_temp_c=request.ambient_temp_c,
        shares=request.shares,
        total_weight_kg=request.total_weight_kg,
        config=config,
        crates=crates,
        scan_warnings=request.scan_warnings,
    )

    return PassportResponse(**result)


@router.post("/stacking", response_model=StackingResponse)
async def build_stacking_plan(request: StackingRequest) -> StackingResponse:
    """Compute a three-tier crate stacking plan."""
    crates = [c.model_dump() for c in request.crates]
    return StackingResponse(**compute_stacking_plan(crates))
