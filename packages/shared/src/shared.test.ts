import { describe, expect, it } from 'vitest';
import {
  MachineStatusSchema,
  TicketStatusSchema,
  UserRoleSchema,
  buildErrorEnvelope,
  parseApiEnv
} from './index.js';

const validBaseEnv: Record<string, string> = {
  NODE_ENV: 'development',
  APP_PORT: '3000',
  WEB_URL: 'http://localhost:5173',
  CORS_ALLOWED_ORIGINS: 'http://localhost:5173',
  DEFAULT_DISPLAY_CURRENCY: 'USD',
  FX_USD_TO_TRY: '35.0',
  FX_USD_TO_EUR: '0.92',
  DATABASE_URL: 'postgresql://physiotwin:pass@localhost:5432/physiotwin',
  REDIS_URL: 'redis://localhost:6379',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
  AI_ENGINE_URL: 'http://localhost:8000',
  INTERNAL_SERVICE_KEY: 'c'.repeat(32),
  MQTT_BROKER_URL: 'mqtts://localhost:8883',
  MQTT_USERNAME: 'api',
  MQTT_PASSWORD: 'secret',
  MINIO_ENDPOINT: 'localhost',
  MINIO_ACCESS_KEY: 'minio',
  MINIO_SECRET_KEY: 'miniopass',
  SEED_ALLOW_DEMO_DATA: 'true'
};

describe('@physiotwin/shared', () => {
  it('accepts canonical glossary enums and rejects forbidden synonyms', () => {
    expect(UserRoleSchema.parse('FIELD_TECHNICIAN')).toBe('FIELD_TECHNICIAN');
    expect(MachineStatusSchema.parse('SENSOR_DRIFT')).toBe('SENSOR_DRIFT');
    expect(TicketStatusSchema.parse('IN_REVIEW')).toBe('IN_REVIEW');
    expect(() => MachineStatusSchema.parse('CALIBRATION_ERROR')).toThrow();
  });

  it('builds a valid standardized error envelope', () => {
    const env = buildErrorEnvelope({
      code: 'TICKET_INVALID_TRANSITION',
      message: 'Forbidden transition',
      httpStatus: 409,
      requestId: 'req_test_01',
      timestamp: '2026-12-19T12:00:00.000Z',
      details: [{ field: 'status', issue: 'OPEN -> CLOSED disallowed' }]
    });
    expect(env.error.code).toBe('TICKET_INVALID_TRANSITION');
    expect(env.error.httpStatus).toBe(409);
  });

  it('parses valid API env and rejects short secrets', () => {
    const parsed = parseApiEnv(validBaseEnv);
    expect(parsed.APP_PORT).toBe(3000);
    expect(parsed.SEED_ALLOW_DEMO_DATA).toBe(true);

    expect(() =>
      parseApiEnv({ ...validBaseEnv, JWT_ACCESS_SECRET: 'too-short' })
    ).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('blocks SEED_ALLOW_DEMO_DATA=true when NODE_ENV=production', () => {
    expect(() =>
      parseApiEnv({
        ...validBaseEnv,
        NODE_ENV: 'production',
        SEED_ALLOW_DEMO_DATA: 'true'
      })
    ).toThrow(/SEED_ALLOW_DEMO_DATA/);
  });
});
