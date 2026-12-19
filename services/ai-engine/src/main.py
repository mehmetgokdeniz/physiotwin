import uuid
from datetime import UTC, datetime
from typing import Annotated

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict

from src.api.agents import router as agents_router
from src.api.predict import router as predict_router
from src.api.signal import router as signal_router
from src.api.visual import router as visual_router
from src.core.config import Settings, get_settings
from src.core.errors import build_error_envelope
from src.core.security import verify_internal_service_key


class HealthResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    status: str
    service: str
    timestamp: str
    llm_provider: str


class InternalStatusResponse(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    status: str
    authenticated: bool
    llm_provider: str
    timestamp: str


def create_app() -> FastAPI:
    app = FastAPI(
        title="PhysioTwin AI Engine",
        version="0.1.0",
        docs_url=None,
        redoc_url=None,
    )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
        request_id = request.headers.get("x-request-id") or f"req_{uuid.uuid4()}"
        if isinstance(exc.detail, dict) and "code" in exc.detail:
            code = str(exc.detail["code"])
            message = str(exc.detail.get("message", "Request failed."))
            request_id = str(exc.detail.get("requestId", request_id))
        else:
            code = "SYSTEM_INTERNAL_ERROR" if exc.status_code >= 500 else "VALIDATION_FAILED"
            message = str(exc.detail)
        envelope = build_error_envelope(
            code=code,
            message=message,
            http_status=exc.status_code,
            request_id=request_id,
        )
        return JSONResponse(
            status_code=exc.status_code,
            content=envelope.model_dump(exclude_none=True),
            headers={"X-Request-Id": request_id},
        )

    @app.get("/health", response_model=HealthResponse)
    async def health(
        settings: Annotated[Settings, Depends(get_settings)],
    ) -> HealthResponse:
        return HealthResponse(
            status="ok",
            service="physiotwin-ai-engine",
            timestamp=datetime.now(UTC).isoformat().replace("+00:00", "Z"),
            llm_provider=settings.LLM_PROVIDER,
        )

    @app.get(
        "/internal/v1/status",
        response_model=InternalStatusResponse,
        dependencies=[Depends(verify_internal_service_key)],
    )
    async def internal_status(
        settings: Annotated[Settings, Depends(get_settings)],
    ) -> InternalStatusResponse:
        return InternalStatusResponse(
            status="ready",
            authenticated=True,
            llm_provider=settings.LLM_PROVIDER,
            timestamp=datetime.now(UTC).isoformat().replace("+00:00", "Z"),
        )

    app.include_router(signal_router)
    app.include_router(predict_router)
    app.include_router(visual_router)
    app.include_router(agents_router)
    return app


app = create_app()
