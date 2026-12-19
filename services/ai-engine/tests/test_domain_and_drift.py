import math

from fastapi.testclient import TestClient

from src.core.config import Settings, get_settings
from src.domain.formulas import (
    clamp_rul,
    compute_data_loss,
    compute_expected_cost_cents,
    compute_monotonic_wear_loss,
    compute_nasa_phm_score,
    compute_pinn_total_loss,
    compute_thermal_physics_residual,
)
from src.drift.detector import detect_channel_drift
from src.main import create_app

VALID_KEY = "z" * 32


def _settings() -> Settings:
    return Settings(
        INTERNAL_SERVICE_KEY=VALID_KEY,
        NEO4J_PASSWORD="strong_neo4j_password",
        MINIO_ACCESS_KEY="minio_dev",
        MINIO_SECRET_KEY="minio_secret",
    )


def test_pinn_total_loss_matches_prd_worked_example() -> None:
    l_data = compute_data_loss([100.0, 50.0], [90.0, 55.0])
    assert math.isclose(l_data, 62.5, abs_tol=1e-6)

    l_phys = compute_thermal_physics_residual(
        thermal_capacity_j_per_k=100.0,
        dt_dt_k_per_s=[0.5],
        power_loss_w=[120.0],
        heat_transfer_ha_w_per_k=2.0,
        temp_c=[60.0],
        ambient_temp_c=25.0,
    )
    assert math.isclose(l_phys, 0.0, abs_tol=1e-6)

    l_mono = compute_monotonic_wear_loss([0.2, -0.3])
    assert math.isclose(l_mono, 0.045, abs_tol=1e-6)

    l_total = compute_pinn_total_loss(
        data_loss=l_data,
        physics_loss=l_phys,
        monotonic_loss=l_mono,
        lambda_data=1.0,
        lambda_physics=0.5,
        lambda_monotonic=2.0,
    )
    assert math.isclose(l_total, 62.59, abs_tol=1e-6)


def test_nasa_phm_score_matches_prd_worked_example() -> None:
    score = compute_nasa_phm_score([40.0, 60.0], [50.0, 50.0])
    assert math.isclose(score, 2.8764, abs_tol=1e-3)


def test_expected_cost_cents_matches_prd_worked_example() -> None:
    cost = compute_expected_cost_cents(
        spare_part_cost_cents=100000,
        planned_labor_cost_cents=20000,
        downtime_cost_cents_per_hr=500000,
        estimated_repair_hours=4.0,
        emergency_penalty_cents=0,
        failure_probability=0.05,
        candidate_time=30.0,
        predicted_rul=50.0,
        rated_life_units=200.0,
    )
    assert cost == 230000


def test_negative_rul_clamped_per_inv04() -> None:
    assert clamp_rul(-12.5) == 0.0
    assert clamp_rul(float("nan")) == 0.0
    assert clamp_rul(42.0) == 42.0


def test_drift_vs_correlated_degradation_inv05() -> None:
    base_a = [50.0 + (i % 3) * 0.1 for i in range(25)]
    base_b = [1.0 + (i % 3) * 0.01 for i in range(25)]

    # Single channel shifts massively while coupled channel stays stationary -> SENSOR_DRIFT
    flag_single, channel, _ = detect_channel_drift(
        {"temp_c": base_a, "vib_rms_g": base_b},
        {"temp_c": [x + 40.0 for x in base_a], "vib_rms_g": base_b},
    )
    assert flag_single == "SUSPECTED_SENSOR_DRIFT"
    assert channel == "temp_c"

    # Both coupled channels shift -> CORRELATED_DEGRADATION
    flag_corr, _, _ = detect_channel_drift(
        {"temp_c": base_a, "vib_rms_g": base_b},
        {"temp_c": [x + 40.0 for x in base_a], "vib_rms_g": [y + 2.5 for y in base_b]},
    )
    assert flag_corr == "CORRELATED_DEGRADATION"


def test_hybrid_predict_endpoint_suppresses_single_drift() -> None:
    app = create_app()
    app.dependency_overrides[get_settings] = _settings
    client = TestClient(app)

    base_t = [45.0 + (i % 3) * 0.1 for i in range(20)]
    base_v = [0.6 + (i % 3) * 0.02 for i in range(20)]
    base_c = [1.2 + (i % 3) * 0.02 for i in range(20)]

    res = client.post(
        "/internal/v1/predict/hybrid",
        headers={"X-Internal-Service-Key": VALID_KEY},
        json={
            "temp_series": [x + 80.0 for x in base_t],
            "vib_rms_series": base_v,
            "current_series": base_c,
            "baseline_temp": base_t,
            "baseline_vib": base_v,
            "baseline_current": base_c,
            "thermal_capacity_j_per_k": 100.0,
            "heat_transfer_ha_w_per_k": 2.0,
            "ambient_temp_c": 25.0,
            "spare_part_cost_cents": 100000,
            "planned_labor_cost_cents": 20000,
            "downtime_cost_cents_per_hr": 500000,
            "estimated_repair_hours": 4.0,
            "rated_life_units": 200.0,
            "mesh_nodes": ["stator", "drive_end_bearing"],
        },
    )
    assert res.status_code == 200
    body = res.json()
    assert body["drift_flag"] == "SUSPECTED_SENSOR_DRIFT"
    assert body["risk_score"] <= 0.48
    assert body["predicted_rul"] >= 0.0
    assert math.isclose(sum(body["tft_attention_json"].values()), 1.0, abs_tol=1e-3)
    assert len(body["cost_curve"]) == 31
