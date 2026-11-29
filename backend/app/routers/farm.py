"""Farm scan aggregation router."""

from fastapi import APIRouter, HTTPException

from app.config import get_constants_config
from app.farm_schemas import FarmAnalyzeRequest, FarmAnalyzeResponse
from app.services.aggregate import aggregate_detections

router = APIRouter(prefix="/farm", tags=["farm"])


@router.post("/analyze", response_model=FarmAnalyzeResponse)
async def analyze_farm(request: FarmAnalyzeRequest) -> FarmAnalyzeResponse:
    """Aggregate detections from a Farm Scan session into ripeness shares and weights."""
    config = get_constants_config()
    thresholds = config.get("thresholds", {})

    scans = [
        {"detections": [d.model_dump(by_alias=True) for d in scan.detections]}
        for scan in request.scans
    ]

    try:
        result = aggregate_detections(
            scans,
            request.total_weight_kg,
            conf_confident=thresholds.get("conf_confident", 0.50),
            conf_uncertain=thresholds.get("conf_uncertain", 0.35),
            uncertain_banner_share=thresholds.get("uncertain_banner_share", 0.30),
            min_fruits=thresholds.get("min_fruits", 10),
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc

    return FarmAnalyzeResponse(**result)
