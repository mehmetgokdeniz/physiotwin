import math

import pytest
from fastapi.testclient import TestClient

from src.core.config import Settings, get_settings
from src.main import create_app
from src.signal.fft import classify_bearing_fault, compute_rms, extract_fft_peak

VALID_KEY = "s" * 32


def _test_settings() -> Settings:
    return Settings(
        INTERNAL_SERVICE_KEY=VALID_KEY,
        NEO4J_PASSWORD="strong_neo4j_password",
        MINIO_ACCESS_KEY="minio_dev",
        MINIO_SECRET_KEY="minio_secret",
    )


def test_rms_matches_prd_worked_example() -> None:
    # PRD Section 5.3: [3, -4, 0, 5] -> sqrt((9+16+0+25)/4) = sqrt(12.5) ~= 3.5355
    result = compute_rms([3.0, -4.0, 0.0, 5.0])
    assert math.isclose(result, 3.5355339, abs_tol=1e-4)


def test_fft_detects_dominant_sine_frequency() -> None:
    sample_rate = 1024.0
    freq_hz = 108.0
    samples = [2.5 * math.sin(2.0 * math.pi * freq_hz * n / sample_rate) for n in range(1024)]
    peak_hz, peak_amp = extract_fft_peak(samples, sample_rate_hz=sample_rate)
    assert math.isclose(peak_hz, freq_hz, abs_tol=1.5)
    assert peak_amp > 2.0


def test_bearing_fault_classification() -> None:
    assert classify_bearing_fault(107.0, 0.5) == "NORMAL"
    assert classify_bearing_fault(107.0, 2.2) == "OUTER_RACE_FAULT"
    assert classify_bearing_fault(163.0, 2.2) == "INNER_RACE_FAULT"
    assert classify_bearing_fault(70.0, 2.2) == "BALL_FAULT"


def test_signal_fft_endpoint_auth_and_output() -> None:
    app = create_app()
    app.dependency_overrides[get_settings] = _test_settings
    client = TestClient(app)

    assert client.post("/internal/v1/signal/fft", json={"samples": [1, 2, 3, 4]}).status_code == 401

    samples = [2.0 * math.sin(2.0 * math.pi * 107.0 * i / 1024.0) for i in range(512)]
    res = client.post(
        "/internal/v1/signal/fft",
        headers={"X-Internal-Service-Key": VALID_KEY},
        json={"samples": samples, "sample_rate_hz": 1024.0},
    )
    assert res.status_code == 200
    body = res.json()
    assert pytest.approx(body["fft_peak_hz"], abs=3.0) == 107.0
    assert body["bearing_fault_class"] == "OUTER_RACE_FAULT"
