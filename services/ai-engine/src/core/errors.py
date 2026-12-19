from datetime import UTC, datetime

from pydantic import BaseModel, ConfigDict, Field


class ErrorDetail(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    field: str = Field(min_length=1)
    issue: str = Field(min_length=1)


class ErrorPayload(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    code: str = Field(min_length=1)
    message: str = Field(min_length=1)
    httpStatus: int = Field(ge=400, le=599)
    requestId: str = Field(min_length=1)
    timestamp: str
    details: list[ErrorDetail] | None = None


class ErrorEnvelope(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    error: ErrorPayload


def build_error_envelope(
    *,
    code: str,
    message: str,
    http_status: int,
    request_id: str,
    details: list[ErrorDetail] | None = None,
) -> ErrorEnvelope:
    return ErrorEnvelope(
        error=ErrorPayload(
            code=code,
            message=message,
            httpStatus=http_status,
            requestId=request_id,
            timestamp=datetime.now(UTC).isoformat().replace("+00:00", "Z"),
            details=details,
        )
    )
