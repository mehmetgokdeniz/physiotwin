export type TwinPartKey = 'stator' | 'drive_end_bearing' | 'rotor_shaft';

export const TWIN_PART_KEYS: readonly TwinPartKey[] = [
  'stator',
  'drive_end_bearing',
  'rotor_shaft'
];

export interface CameraGoal {
  position: [number, number, number];
  target: [number, number, number];
}

export const OVERVIEW_CAMERA_GOAL: CameraGoal = {
  position: [3.3, 2.0, 3.6],
  target: [0.35, 0.85, 0]
};

export interface HighestRiskResult {
  node: TwinPartKey;
  risk: number;
}

export function findHighestRiskComponent(
  componentRisk: Record<string, number>
): HighestRiskResult | null {
  let best: HighestRiskResult | null = null;
  for (const key of TWIN_PART_KEYS) {
    const raw = componentRisk[key];
    if (typeof raw !== 'number' || !Number.isFinite(raw)) {
      continue;
    }
    const clamped = Math.max(0, Math.min(1, raw));
    if (best === null || clamped > best.risk) {
      best = { node: key, risk: clamped };
    }
  }
  return best;
}

export function isInternalTwinPart(node: string): boolean {
  return node === 'drive_end_bearing' || node === 'rotor_shaft';
}

export function resolveCameraGoal(node: string | null, exploded: boolean): CameraGoal {
  const offset = exploded ? 0.65 : 0;

  if (node === 'stator') {
    return {
      position: [1.1, 1.85, 2.45],
      target: [0, 0.85, 0]
    };
  }
  if (node === 'drive_end_bearing') {
    const x = 0.88 + offset;
    return {
      position: [x + 0.95, 1.25, 1.15],
      target: [x, 0.85, 0]
    };
  }
  if (node === 'rotor_shaft') {
    const x = 0.35 + offset * 0.45;
    return {
      position: [x + 1.15, 1.35, 1.45],
      target: [x, 0.85, 0]
    };
  }
  return OVERVIEW_CAMERA_GOAL;
}
