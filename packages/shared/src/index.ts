export * from './enums.js';
export * from './errors.js';
export * from './env.js';
export * from './auth.js';
export * from './assets.js';
export * from './telemetry.js';
export * from './predictions.js';
export * from './visual.js';
export * from './tickets.js';

export const HEALTH_STATUSES = ['ok', 'degraded', 'down'] as const;
export type HealthComponentStatus = (typeof HEALTH_STATUSES)[number];

export interface HealthResponse {
  status: HealthComponentStatus;
  service: string;
  timestamp: string;
  dependencies: Record<string, HealthComponentStatus>;
}
