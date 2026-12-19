import base64
import binascii

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

from src.core.security import verify_internal_service_key
from src.visual.patchcore_service import result_to_base64_mask, score_visual_frame

router = APIRouter(
    prefix="/internal/v1/visual",
    tags=["visual"],
    dependencies=[Depends(verify_internal_service_key)],
)


class PatchCoreRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    image_base64: str = Field(min_length=8, max_length=15_000_000)
    anomaly_threshold: float = Field(default=0.50, ge=0.0, le=1.0)


class PatchCoreResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    visual_anomaly_score: float
    is_anomaly: bool
    heatmap_png_base64: str
    license_notice: str


@router.post("/patchcore", response_model=PatchCoreResponse)
async def inspect_visual_frame(payload: PatchCoreRequest) -> PatchCoreResponse:
    try:
        raw_bytes = base64.b64decode(payload.image_base64, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail={"code": "UPLOAD_UNSUPPORTED_MIME", "message": "Invalid base64 image payload."},
        ) from exc

    if len(raw_bytes) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail={"code": "UPLOAD_FILE_TOO_LARGE", "message": "Image exceeds 10 MB limit."},
        )

    try:
        result = score_visual_frame(raw_bytes, anomaly_threshold=payload.anomaly_threshold)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail={"code": "UPLOAD_UNSUPPORTED_MIME", "message": str(exc)},
        ) from exc

    return PatchCoreResponse(
        visual_anomaly_score=result.visual_anomaly_score,
        is_anomaly=result.is_anomaly,
        heatmap_png_base64=result_to_base64_mask(result),
        license_notice=result.license_notice,
    )
