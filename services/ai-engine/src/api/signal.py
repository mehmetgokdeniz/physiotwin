from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field

from src.core.security import verify_internal_service_key
from src.signal.fft import (
    BearingFaultClass,
    classify_bearing_fault,
    compute_rms,
    extract_fft_peak,
)

router = APIRouter(
    prefix="/internal/v1/signal",
    tags=["signal"],
    dependencies=[Depends(verify_internal_service_key)],
)


class FftRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    samples: list[float] = Field(min_length=4, max_length=4096)
    sample_rate_hz: float = Field(default=1000.0, gt=0.0, le=100000.0)
    bpfo_hz: float = Field(default=107.4, gt=0.0, le=10000.0)
    bpfi_hz: float = Field(default=162.6, gt=0.0, le=10000.0)


class FftResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    vib_rms_g: float
    fft_peak_hz: float
    fft_peak_amp: float
    bearing_fault_class: BearingFaultClass


@router.post("/fft", response_model=FftResponse)
async def analyze_fft(payload: FftRequest) -> FftResponse:
    try:
        rms = compute_rms(payload.samples)
        peak_hz, peak_amp = extract_fft_peak(payload.samples, payload.sample_rate_hz)
        fault = classify_bearing_fault(
            peak_hz,
            rms,
            bpfo_hz=payload.bpfo_hz,
            bpfi_hz=payload.bpfi_hz,
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "TELEMETRY_OUT_OF_RANGE", "message": str(exc)},
        ) from exc

    return FftResponse(
        vib_rms_g=round(rms, 6),
        fft_peak_hz=peak_hz,
        fft_peak_amp=peak_amp,
        bearing_fault_class=fault,
    )
