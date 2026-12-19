import base64

import pytest
from fastapi.testclient import TestClient

from src.core.config import Settings, get_settings
from src.main import create_app
from src.visual.patchcore_service import is_valid_image_bytes, score_visual_frame

VALID_KEY = "v" * 32


def _settings() -> Settings:
    return Settings(
        INTERNAL_SERVICE_KEY=VALID_KEY,
        NEO4J_PASSWORD="strong_neo4j_password",
        MINIO_ACCESS_KEY="minio_dev",
        MINIO_SECRET_KEY="minio_secret",
    )


def test_rejects_spoofed_non_image_bytes() -> None:
    fake_exe = b"MZ\x90\x00\x03\x00\x00\x00\x04\x00\x00\x00"
    assert not is_valid_image_bytes(fake_exe)
    with pytest.raises(ValueError, match="PNG or JPEG"):
        score_visual_frame(fake_exe)


def test_healthy_vs_defective_synthetic_image_scoring() -> None:
    png_header = b"\x89PNG\r\n\x1a\n"
    healthy = png_header + bytes([128] * 1024)
    defective = png_header + bytes([0 if i % 2 == 0 else 255 for i in range(1024)])

    res_h = score_visual_frame(healthy, anomaly_threshold=0.50)
    res_d = score_visual_frame(defective, anomaly_threshold=0.50)

    assert res_h.visual_anomaly_score < res_d.visual_anomaly_score
    assert not res_h.is_anomaly
    assert res_d.is_anomaly
    assert res_d.heatmap_png_bytes[:8] == png_header
    assert "CC BY-NC-SA 4.0" in res_d.license_notice


def test_patchcore_endpoint_auth_and_mask_output() -> None:
    app = create_app()
    app.dependency_overrides[get_settings] = _settings
    client = TestClient(app)

    png = b"\x89PNG\r\n\x1a\n" + bytes([0, 255] * 256)
    b64 = base64.b64encode(png).decode("ascii")

    assert (
        client.post("/internal/v1/visual/patchcore", json={"image_base64": b64}).status_code == 401
    )

    spoof_b64 = base64.b64encode(b"MZ_FAKE_EXECUTABLE").decode("ascii")
    bad = client.post(
        "/internal/v1/visual/patchcore",
        headers={"X-Internal-Service-Key": VALID_KEY},
        json={"image_base64": spoof_b64},
    )
    assert bad.status_code == 415
    assert bad.json()["error"]["code"] == "UPLOAD_UNSUPPORTED_MIME"

    ok = client.post(
        "/internal/v1/visual/patchcore",
        headers={"X-Internal-Service-Key": VALID_KEY},
        json={"image_base64": b64},
    )
    assert ok.status_code == 200
    body = ok.json()
    assert body["is_anomaly"] is True
    assert base64.b64decode(body["heatmap_png_base64"])[:8] == b"\x89PNG\r\n\x1a\n"
