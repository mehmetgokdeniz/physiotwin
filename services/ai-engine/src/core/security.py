import hmac
import uuid
from typing import Annotated

from fastapi import Depends, Header, HTTPException, Request, status

from src.core.config import Settings, get_settings


def verify_internal_service_key(
    request: Request,
    settings: Annotated[Settings, Depends(get_settings)],
    x_internal_service_key: Annotated[str | None, Header(alias="X-Internal-Service-Key")] = None,
) -> None:
    """Validate X-Internal-Service-Key using constant-time digest comparison."""
    expected = settings.INTERNAL_SERVICE_KEY.get_secret_value()
    provided = x_internal_service_key or ""
    if not provided or not hmac.compare_digest(provided.encode("utf-8"), expected.encode("utf-8")):
        request_id = request.headers.get("x-request-id") or f"req_{uuid.uuid4()}"
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail={
                "code": "INTERNAL_SERVICE_UNAUTHORIZED",
                "message": "Unauthorized internal service request.",
                "requestId": request_id,
            },
        )
