"""Deterministic MQTT replay simulator for PhysioTwin (NASA C-MAPSS FD001 / synthetic vibration)."""

from __future__ import annotations

import json
import math
import os
import time
from datetime import UTC, datetime
from pathlib import Path
from typing import Any


def generate_vibration_window(
    *,
    sample_count: int = 256,
    sample_rate_hz: float = 1000.0,
    fault_freq_hz: float = 107.4,
    amplitude: float = 0.25,
    phase: float = 0.0,
) -> list[float]:
    return [
        round(
            amplitude * math.sin(2.0 * math.pi * fault_freq_hz * i / sample_rate_hz + phase),
            5,
        )
        for i in range(sample_count)
    ]


def build_frame(cycle: int, total_cycles: int, temp_base: float = 48.0) -> dict[str, Any]:
    progress = min(1.0, max(0.0, cycle / max(1, total_cycles)))
    temp_c = round(temp_base + 38.0 * (progress**1.6), 2)
    vib_amp = 0.2 + 2.4 * (progress**2)
    current_a = round(1.2 + 1.8 * (progress**1.3), 3)
    window = generate_vibration_window(amplitude=vib_amp, phase=cycle * 0.1)
    return {
        "time": datetime.now(UTC).isoformat().replace("+00:00", "Z"),
        "temp_c": temp_c,
        "ambient_temp_c": 24.5,
        "vib_x": round(0.15 * vib_amp, 4),
        "vib_y": round(-0.12 * vib_amp, 4),
        "vib_z": round(0.98 + 0.35 * vib_amp, 4),
        "current_a": current_a,
        "gas_ppm": round(10.0 + 18.0 * progress, 2),
        "humidity_pct": 42.5,
        "vib_window_1khz": window,
    }


def load_cmapss_rows(path: Path, unit_id: int = 1) -> list[list[float]]:
    if not path.exists():
        return []
    rows: list[list[float]] = []
    for line in path.read_text(encoding="utf-8").splitlines():
        parts = [p for p in line.strip().split() if p]
        if len(parts) >= 26 and int(parts[0]) == unit_id:
            rows.append([float(v) for v in parts])
    return rows


def main() -> None:
    import paho.mqtt.client as mqtt

    broker_host = os.environ.get("MQTT_HOST", "127.0.0.1")
    broker_port = int(os.environ.get("MQTT_PORT", "1883"))
    topic_key = os.environ.get("SIM_MQTT_TOPIC_KEY", "esp32_dc_rig")
    hz = float(os.environ.get("SIM_RATE_HZ", "10.0"))
    interval = 1.0 / max(0.5, hz)

    client = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2)
    username = os.environ.get("MQTT_USERNAME")
    password = os.environ.get("MQTT_PASSWORD")
    if username and password:
        client.username_pw_set(username, password)
    client.connect(broker_host, broker_port, keepalive=30)
    client.loop_start()

    cmapss_path = Path("data/raw/cmapss/train_FD001.txt")
    rows = load_cmapss_rows(cmapss_path, unit_id=1)
    total = len(rows) if rows else 200
    topic = f"physiotwin/{topic_key}/telemetry"
    heartbeat_topic = f"physiotwin/{topic_key}/heartbeat"

    try:
        cycle = 0
        while True:
            frame = build_frame(cycle % total, total)
            client.publish(topic, json.dumps(frame), qos=1)
            if cycle % 30 == 0:
                hb = {
                    "time": frame["time"],
                    "firmware_version": "sim-1.0.0",
                    "rssi_dbm": -50,
                }
                client.publish(heartbeat_topic, json.dumps(hb), qos=0)
            cycle += 1
            time.sleep(interval)
    finally:
        client.loop_stop()
        client.disconnect()


if __name__ == "__main__":
    main()
