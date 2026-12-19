import cmath
import math
from typing import Literal

BearingFaultClass = Literal["NORMAL", "INNER_RACE_FAULT", "OUTER_RACE_FAULT", "BALL_FAULT"]


def compute_rms(samples: list[float]) -> float:
    """Compute Root Mean Square vibration magnitude (g) per PRD Section 5.3."""
    if not samples:
        raise ValueError("samples must not be empty")
    mean_square = sum(x * x for x in samples) / len(samples)
    return math.sqrt(mean_square)


def _next_power_of_two(n: int) -> int:
    power = 1
    while power < n:
        power <<= 1
    return power


def _cooley_tukey_fft(signal: list[complex]) -> list[complex]:
    n = len(signal)
    if n <= 1:
        return signal
    even = _cooley_tukey_fft(signal[0::2])
    odd = _cooley_tukey_fft(signal[1::2])
    half = n // 2
    combined: list[complex] = [0j] * n
    for k in range(half):
        twiddle = cmath.exp(-2j * math.pi * k / n) * odd[k]
        combined[k] = even[k] + twiddle
        combined[k + half] = even[k] - twiddle
    return combined


def extract_fft_peak(
    samples: list[float],
    sample_rate_hz: float = 1000.0,
) -> tuple[float, float]:
    """Return dominant non-DC frequency (Hz) and normalized amplitude via FFT."""
    if len(samples) < 4:
        raise ValueError("At least 4 samples are required for FFT analysis")
    if sample_rate_hz <= 0:
        raise ValueError("sample_rate_hz must be positive")

    mean_val = sum(samples) / len(samples)
    centered = [x - mean_val for x in samples]
    n_orig = len(centered)
    n_fft = _next_power_of_two(n_orig)
    padded: list[complex] = [complex(x, 0.0) for x in centered] + [0j] * (n_fft - n_orig)

    spectrum = _cooley_tukey_fft(padded)
    half = n_fft // 2

    peak_bin = 1
    peak_amp = 0.0
    for k in range(1, half):
        amp = (2.0 / n_orig) * abs(spectrum[k])
        if amp > peak_amp:
            peak_amp = amp
            peak_bin = k

    peak_hz = peak_bin * sample_rate_hz / n_fft
    return round(peak_hz, 4), round(peak_amp, 6)


def classify_bearing_fault(
    peak_hz: float,
    vib_rms_g: float,
    *,
    bpfo_hz: float = 107.4,
    bpfi_hz: float = 162.6,
    bsf_hz: float = 70.5,
    tolerance_hz: float = 8.0,
    normal_rms_limit: float = 1.2,
) -> BearingFaultClass:
    """Rule-anchored spectral classifier aligned with CWRU bearing fault signatures."""
    if vib_rms_g < normal_rms_limit:
        return "NORMAL"
    if abs(peak_hz - bpfo_hz) <= tolerance_hz:
        return "OUTER_RACE_FAULT"
    if abs(peak_hz - bpfi_hz) <= tolerance_hz:
        return "INNER_RACE_FAULT"
    if abs(peak_hz - bsf_hz) <= tolerance_hz:
        return "BALL_FAULT"
    # High RMS outside exact nominal band defaults to outer-race impact check
    return "NORMAL" if vib_rms_g < normal_rms_limit * 1.5 else "OUTER_RACE_FAULT"
