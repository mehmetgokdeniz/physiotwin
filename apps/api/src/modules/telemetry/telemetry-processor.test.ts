import { describe, expect, it } from 'vitest';
import { MqttTelemetryPayloadSchema } from '@physiotwin/shared';
import {
  createImputationState,
  imputeMissingScalars,
  isHeartbeatExpired
} from './telemetry-processor';

describe('TelemetryProcessor', () => {
  it('interpolates up to 3 missing samples then flags INTERPOLATION_GAP', () => {
    const state = createImputationState();

    const first = imputeMissingScalars(state, {
      temp_c: 60.5,
      vib_x: 0.2,
      vib_y: 0.3,
      vib_z: 1.0,
      current_a: 1.5
    });
    expect(first.qualityFlag).toBe('VALID');
    expect(first.values.tempC).toBe(60.5);

    for (let i = 0; i < 3; i += 1) {
      const gap = imputeMissingScalars(state, {
        temp_c: null,
        vib_x: 0.2,
        vib_y: 0.3,
        vib_z: 1.0,
        current_a: 1.5
      });
      expect(gap.qualityFlag).toBe('INTERPOLATED');
      expect(gap.values.tempC).toBe(60.5);
    }

    const fourth = imputeMissingScalars(state, {
      temp_c: null,
      vib_x: 0.2,
      vib_y: 0.3,
      vib_z: 1.0,
      current_a: 1.5
    });
    expect(fourth.qualityFlag).toBe('INTERPOLATION_GAP');
  });

  it('rejects out-of-range temperature and negative current frames', () => {
    expect(() =>
      MqttTelemetryPayloadSchema.parse({
        time: '2026-12-19T12:00:00.000Z',
        temp_c: 999
      })
    ).toThrow();

    expect(() =>
      MqttTelemetryPayloadSchema.parse({
        time: '2026-12-19T12:00:00.000Z',
        current_a: -1.5
      })
    ).toThrow();
  });

  it('detects stale machine heartbeat after 10 seconds', () => {
    const now = 100_000;
    expect(isHeartbeatExpired(new Date(now - 9_000), now)).toBe(false);
    expect(isHeartbeatExpired(new Date(now - 11_000), now)).toBe(true);
    expect(isHeartbeatExpired(null, now)).toBe(true);
  });
});
