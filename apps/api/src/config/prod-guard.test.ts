import { describe, expect, it } from 'vitest';
import { parseApiEnv } from '@physiotwin/shared';

describe('PROD_CONFIG security & fail-fast guards', () => {
  const validProd: Record<string, string> = {
    NODE_ENV: 'production',
    APP_PORT: '3000',
    WEB_URL: 'https://physiotwin.example.com',
    CORS_ALLOWED_ORIGINS: 'https://physiotwin.example.com',
    FX_USD_TO_TRY: '35.0',
    FX_USD_TO_EUR: '0.92',
    DATABASE_URL: 'postgresql://u:p@timescaledb:5432/physiotwin',
    REDIS_URL: 'redis://redis:6379',
    JWT_ACCESS_SECRET: 'A'.repeat(40),
    JWT_REFRESH_SECRET: 'B'.repeat(40),
    AI_ENGINE_URL: 'http://ai-engine:8000',
    INTERNAL_SERVICE_KEY: 'C'.repeat(40),
    MQTT_BROKER_URL: 'mqtts://mosquitto:8883',
    MQTT_USERNAME: 'physiotwin_api',
    MQTT_PASSWORD: 'strong_mqtt_password',
    MQTT_REJECT_UNAUTHORIZED: 'true',
    MINIO_ENDPOINT: 'minio',
    MINIO_ACCESS_KEY: 'minio_key',
    MINIO_SECRET_KEY: 'minio_secret',
    SEED_ALLOW_DEMO_DATA: 'false'
  };

  it('passes valid hardened production environment', () => {
    const parsed = parseApiEnv(validProd);
    expect(parsed.NODE_ENV).toBe('production');
    expect(parsed.SEED_ALLOW_DEMO_DATA).toBe(false);
    expect(parsed.MQTT_REJECT_UNAUTHORIZED).toBe(true);
  });

  it('fails fast when demo seeding is enabled in production (SEC-07)', () => {
    expect(() =>
      parseApiEnv({ ...validProd, SEED_ALLOW_DEMO_DATA: 'true' })
    ).toThrow(/SEED_ALLOW_DEMO_DATA/);
  });

  it('fails fast on short internal/JWT secrets (SEC-01)', () => {
    expect(() => parseApiEnv({ ...validProd, INTERNAL_SERVICE_KEY: 'weak' })).toThrow(
      /INTERNAL_SERVICE_KEY/
    );
    expect(() => parseApiEnv({ ...validProd, JWT_REFRESH_SECRET: 'weak' })).toThrow(
      /JWT_REFRESH_SECRET/
    );
  });
});
