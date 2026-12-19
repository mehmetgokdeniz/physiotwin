import type { MachineStatus } from '@physiotwin/shared';

export const TWIN_COLORS = {
  healthy: '#10B981',
  warning: '#F59E0B',
  critical: '#EF4444',
  drift: '#8B5CF6',
  maintenance: '#06B6D4',
  offline: '#64748B'
} as const;

export function resolveComponentHex(
  riskScore: number,
  machineStatus: MachineStatus
): string {
  // INV-05: SENSOR_DRIFT uses distinct violet instead of mechanical red.
  if (machineStatus === 'SENSOR_DRIFT') {
    return TWIN_COLORS.drift;
  }
  if (machineStatus === 'MAINTENANCE') {
    return TWIN_COLORS.maintenance;
  }
  if (machineStatus === 'OFFLINE') {
    return TWIN_COLORS.offline;
  }

  const clamped = Math.max(0, Math.min(1, Number.isFinite(riskScore) ? riskScore : 0));
  if (clamped >= 0.8) {
    return TWIN_COLORS.critical;
  }
  if (clamped >= 0.5) {
    return TWIN_COLORS.warning;
  }
  return TWIN_COLORS.healthy;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
