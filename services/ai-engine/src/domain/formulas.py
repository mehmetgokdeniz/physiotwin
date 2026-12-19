"""Pure mathematical domain formulas for PhysioTwin (PRD Section 5)."""

from __future__ import annotations

import math
from decimal import ROUND_HALF_UP, Decimal


def clamp_rul(predicted_rul: float) -> float:
    """Enforce INV-04: Remaining Useful Life must be non-negative."""
    if math.isnan(predicted_rul) or math.isinf(predicted_rul):
        return 0.0
    return max(0.0, predicted_rul)


def compute_data_loss(y_pred: list[float], y_true: list[float]) -> float:
    """Mean Squared Error data loss L_data."""
    if not y_pred or len(y_pred) != len(y_true):
        raise ValueError("y_pred and y_true must be non-empty and equal length")
    return sum((p - t) ** 2 for p, t in zip(y_pred, y_true, strict=True)) / len(y_pred)


def compute_thermal_physics_residual(
    *,
    thermal_capacity_j_per_k: float,
    dt_dt_k_per_s: list[float],
    power_loss_w: list[float],
    heat_transfer_ha_w_per_k: float,
    temp_c: list[float],
    ambient_temp_c: float,
) -> float:
    """Thermal energy-balance ODE residual loss L_physics (PRD Section 5.1)."""
    m = len(dt_dt_k_per_s)
    if m == 0 or len(power_loss_w) != m or len(temp_c) != m:
        raise ValueError("Physics collocation arrays must be non-empty and equal length")
    total = 0.0
    for dtdt, p_loss, temp in zip(dt_dt_k_per_s, power_loss_w, temp_c, strict=True):
        lhs = thermal_capacity_j_per_k * dtdt
        rhs = p_loss - heat_transfer_ha_w_per_k * (temp - ambient_temp_c)
        total += (lhs - rhs) ** 2
    return total / m


def compute_monotonic_wear_loss(wear_derivatives: list[float]) -> float:
    """Monotonicity penalty L_monotonic for dD/dt < 0 (PRD Section 5.1)."""
    if not wear_derivatives:
        raise ValueError("wear_derivatives must not be empty")
    return sum(max(0.0, -dd) ** 2 for dd in wear_derivatives) / len(wear_derivatives)


def compute_pinn_total_loss(
    *,
    data_loss: float,
    physics_loss: float,
    monotonic_loss: float,
    lambda_data: float = 1.0,
    lambda_physics: float = 0.5,
    lambda_monotonic: float = 2.0,
) -> float:
    """Composite PINN loss L_total = l1*L_data + l2*L_physics + l3*L_monotonic."""
    return (
        lambda_data * data_loss + lambda_physics * physics_loss + lambda_monotonic * monotonic_loss
    )


def compute_nasa_phm_score(y_pred: list[float], y_true: list[float]) -> float:
    """Asymmetric NASA PHM RUL score penalizing late predictions more heavily (PRD §5.2)."""
    if not y_pred or len(y_pred) != len(y_true):
        raise ValueError("y_pred and y_true must be non-empty and equal length")
    score = 0.0
    for pred, true in zip(y_pred, y_true, strict=True):
        d = pred - true
        if d < 0:
            score += math.exp(-d / 13.0) - 1.0
        else:
            score += math.exp(d / 10.0) - 1.0
    return score


def compute_expected_cost_cents(
    *,
    spare_part_cost_cents: int,
    planned_labor_cost_cents: int,
    downtime_cost_cents_per_hr: int,
    estimated_repair_hours: float,
    emergency_penalty_cents: int,
    failure_probability: float,
    candidate_time: float,
    predicted_rul: float,
    rated_life_units: float,
) -> int:
    """Expected maintenance cost strictly in integer USD cents (INV-01, PRD §5.4)."""
    if rated_life_units <= 0:
        raise ValueError("rated_life_units must be positive")
    f_prob = max(0.0, min(1.0, failure_probability))
    planned = spare_part_cost_cents + planned_labor_cost_cents
    unplanned_base = Decimal(str(downtime_cost_cents_per_hr)) * Decimal(str(estimated_repair_hours))
    risk_term = Decimal(str(f_prob)) * (unplanned_base + Decimal(emergency_penalty_cents))

    unused_life = max(0.0, predicted_rul - candidate_time)
    early_waste = math.floor(spare_part_cost_cents * (unused_life / rated_life_units))

    total = Decimal(planned) + risk_term + Decimal(early_waste)
    return int(total.quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def optimize_maintenance_window(
    *,
    spare_part_cost_cents: int,
    planned_labor_cost_cents: int,
    downtime_cost_cents_per_hr: int,
    estimated_repair_hours: float,
    predicted_rul: float,
    rated_life_units: float,
    horizon_days: int = 30,
) -> tuple[int, int, list[tuple[int, float, float, int]]]:
    """Return (optimal_day, min_cost_cents, [(day, fail_prob, survival_prob, cost_cents)])."""
    scale = max(1.0, predicted_rul)
    curve: list[tuple[int, float, float, int]] = []
    best_day = 0
    best_cost = -1

    for day in range(horizon_days + 1):
        # Weibull survival curve S(t) = exp(-(t/scale)^2.2)
        survival = math.exp(-((day / scale) ** 2.2))
        failure_prob = max(0.0, min(1.0, 1.0 - survival))
        cost = compute_expected_cost_cents(
            spare_part_cost_cents=spare_part_cost_cents,
            planned_labor_cost_cents=planned_labor_cost_cents,
            downtime_cost_cents_per_hr=downtime_cost_cents_per_hr,
            estimated_repair_hours=estimated_repair_hours,
            emergency_penalty_cents=0,
            failure_probability=failure_prob,
            candidate_time=float(day),
            predicted_rul=predicted_rul,
            rated_life_units=rated_life_units,
        )
        curve.append((day, round(failure_prob, 5), round(survival, 5), cost))
        if best_cost < 0 or cost < best_cost:
            best_cost = cost
            best_day = day

    return best_day, best_cost, curve
