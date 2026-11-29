"""Market advisor router running the deterministic economics engine."""

from fastapi import APIRouter

from app.config import get_constants_config, merge_overrides
from app.farm_schemas import AdvisorRequest, AdvisorResponse
from app.services.economics import compute_recommendation
from app.services.lot_check import check_single_lot

router = APIRouter(prefix="/advisor", tags=["advisor"])


@router.post("/recommend", response_model=AdvisorResponse)
async def recommend(request: AdvisorRequest) -> AdvisorResponse:
    """Run the economics engine and return per-class market recommendations."""
    base_config = get_constants_config()
    config = merge_overrides(base_config, request.overrides)

    local_market = request.local.model_dump()
    distant_market = request.distant.model_dump()

    result = compute_recommendation(
        request.quantities_kg,
        local_market,
        distant_market,
        request.ambient_temp_c,
        config,
    )

    total_qty = sum(request.quantities_kg.values())
    if total_qty > 0:
        shares = {k: v / total_qty for k, v in request.quantities_kg.items()}
    else:
        shares = {k: 0.0 for k in request.quantities_kg}

    lot_check = check_single_lot(
        shares,
        distant_market["distance_km"],
        request.ambient_temp_c,
        distant_market.get("reefer", False),
        config,
        distant_market.get("reefer_setpoint_c"),
    )

    return AdvisorResponse(
        per_class=result["per_class"],
        totals=result["totals"],
        lot_check=lot_check,
        assumptions_used=config,
    )
