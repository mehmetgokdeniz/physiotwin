import type { QualityFlag } from '@physiotwin/shared';

export interface ScalarSample {
  tempC: number;
  vibX: number;
  vibY: number;
  vibZ: number;
  currentA: number;
}

export interface ImputationState {
  lastValid: ScalarSample | null;
  consecutiveGaps: Record<keyof ScalarSample, number>;
}

const MAX_INTERPOLATION_GAPS = 3;

export function createImputationState(): ImputationState {
  return {
    lastValid: null,
    consecutiveGaps: { tempC: 0, vibX: 0, vibY: 0, vibZ: 0, currentA: 0 }
  };
}

export function imputeMissingScalars(
  state: ImputationState,
  raw: {
    temp_c?: number | null | undefined;
    vib_x?: number | null | undefined;
    vib_y?: number | null | undefined;
    vib_z?: number | null | undefined;
    current_a?: number | null | undefined;
  }
): { values: ScalarSample; qualityFlag: QualityFlag } {
  const prev = state.lastValid;
  let usedInterpolation = false;
  let exceededGap = false;

  const resolveField = (
    key: keyof ScalarSample,
    incoming: number | null | undefined,
    fallbackZero: number
  ): number => {
    if (incoming !== null && incoming !== undefined) {
      state.consecutiveGaps[key] = 0;
      return incoming;
    }
    state.consecutiveGaps[key] += 1;
    if (prev !== null && state.consecutiveGaps[key] <= MAX_INTERPOLATION_GAPS) {
      usedInterpolation = true;
      return prev[key];
    }
    exceededGap = true;
    return prev !== null ? prev[key] : fallbackZero;
  };

  const values: ScalarSample = {
    tempC: resolveField('tempC', raw.temp_c, 0),
    vibX: resolveField('vibX', raw.vib_x, 0),
    vibY: resolveField('vibY', raw.vib_y, 0),
    vibZ: resolveField('vibZ', raw.vib_z, 0),
    currentA: resolveField('currentA', raw.current_a, 0)
  };

  state.lastValid = values;
  const qualityFlag: QualityFlag = exceededGap
    ? 'INTERPOLATION_GAP'
    : usedInterpolation
      ? 'INTERPOLATED'
      : 'VALID';
  return { values, qualityFlag };
}

export function isHeartbeatExpired(
  lastSeenAt: Date | null,
  nowMs: number = Date.now(),
  timeoutMs: number = 10_000
): boolean {
  if (lastSeenAt === null) {
    return true;
  }
  return nowMs - lastSeenAt.getTime() > timeoutMs;
}
