import math
from typing import Literal

DriftClassification = Literal["NONE", "SUSPECTED_SENSOR_DRIFT", "CORRELATED_DEGRADATION"]


def ks_two_sample_stat(sample_a: list[float], sample_b: list[float]) -> tuple[float, float]:
    """Compute two-sample Kolmogorov-Smirnov statistic D and asymptotic p-value."""
    n1 = len(sample_a)
    n2 = len(sample_b)
    if n1 == 0 or n2 == 0:
        return 0.0, 1.0

    sa = sorted(sample_a)
    sb = sorted(sample_b)
    all_vals = sorted(set(sa + sb))
    i = 0
    j = 0
    d_max = 0.0
    for val in all_vals:
        while i < n1 and sa[i] <= val:
            i += 1
        while j < n2 and sb[j] <= val:
            j += 1
        diff = abs(i / n1 - j / n2)
        if diff > d_max:
            d_max = diff

    ne = (n1 * n2) / (n1 + n2)
    lam = (math.sqrt(ne) + 0.12 + 0.11 / math.sqrt(ne)) * d_max
    if lam <= 0.0:
        return d_max, 1.0
    # Kolmogorov survival series approximation
    p_sum = 0.0
    for k in range(1, 101):
        term = ((-1) ** (k - 1)) * math.exp(-2.0 * (k * k) * (lam * lam))
        p_sum += term
        if abs(term) < 1e-12:
            break
    p_value = max(0.0, min(1.0, 2.0 * p_sum))
    return round(d_max, 6), round(p_value, 6)


def detect_channel_drift(
    baseline_channels: dict[str, list[float]],
    recent_channels: dict[str, list[float]],
    *,
    drift_p_threshold: float = 0.01,
    stable_p_threshold: float = 0.05,
) -> tuple[DriftClassification, str | None, dict[str, float]]:
    """Enforce INV-05: single-channel shift with stable coupled channels -> SENSOR_DRIFT."""
    drifted: list[str] = []
    stable_count = 0
    p_values: dict[str, float] = {}

    for channel, baseline in baseline_channels.items():
        recent = recent_channels.get(channel, [])
        if len(baseline) < 5 or len(recent) < 5:
            continue
        _, p_val = ks_two_sample_stat(baseline, recent)
        p_values[channel] = p_val
        if p_val < drift_p_threshold:
            drifted.append(channel)
        elif p_val >= stable_p_threshold:
            stable_count += 1

    if len(drifted) == 0:
        return "NONE", None, p_values
    if len(drifted) == 1 and stable_count >= 1:
        return "SUSPECTED_SENSOR_DRIFT", drifted[0], p_values
    return "CORRELATED_DEGRADATION", drifted[0], p_values
