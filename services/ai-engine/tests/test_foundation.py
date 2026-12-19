import pytest
from fastapi.testclient import TestClient
from pydantic import ValidationError

from src.core.config import Settings, get_settings
from src.main import create_app

VALID_KEY = "k" * 32


def _make_test_settings() -> Settings:
    return Settings(
        INTERNAL_SERVICE_KEY=VALID_KEY,
        NEO4J_PASSWORD="strong_neo4j_password",
        MINIO_ACCESS_KEY="minio_dev",
        MINIO_SECRET_KEY="minio_secret",
        LLM_PROVIDER="ollama",
    )


def test_settings_rejects_short_internal_key() -> None:
    with pytest.raises(ValidationError):
        Settings(
            INTERNAL_SERVICE_KEY="short",
            NEO4J_PASSWORD="strong_neo4j_password",
            MINIO_ACCESS_KEY="minio_dev",
            MINIO_SECRET_KEY="minio_secret",
        )


def test_health_endpoint_returns_utc_ok() -> None:
    app = create_app()
    app.dependency_overrides[get_settings] = _make_test_settings
    client = TestClient(app)

    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["service"] == "physiotwin-ai-engine"
    assert body["timestamp"].endswith("Z")


def test_internal_endpoint_rejects_missing_or_wrong_key() -> None:
    app = create_app()
    app.dependency_overrides[get_settings] = _make_test_settings
    client = TestClient(app)

    missing = client.get("/internal/v1/status")
    assert missing.status_code == 401
    assert missing.json()["error"]["code"] == "INTERNAL_SERVICE_UNAUTHORIZED"

    wrong = client.get("/internal/v1/status", headers={"X-Internal-Service-Key": "x" * 32})
    assert wrong.status_code == 401
    assert wrong.json()["error"]["code"] == "INTERNAL_SERVICE_UNAUTHORIZED"


def test_internal_endpoint_allows_valid_key() -> None:
    app = create_app()
    app.dependency_overrides[get_settings] = _make_test_settings
    client = TestClient(app)

    ok = client.get("/internal/v1/status", headers={"X-Internal-Service-Key": VALID_KEY})
    assert ok.status_code == 200
    assert ok.json()["authenticated"] is True
