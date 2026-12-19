import { describe, expect, it } from 'vitest';
import {
  findHighestRiskComponent,
  isInternalTwinPart,
  OVERVIEW_CAMERA_GOAL,
  resolveCameraGoal
} from './twin-focus';

describe('twin-focus helpers', () => {
  it('picks the highest valid risk component among known motor parts', () => {
    const result = findHighestRiskComponent({
      stator: 0.71,
      drive_end_bearing: 0.88,
      rotor_shaft: 0.42
    });
    expect(result).toEqual({ node: 'drive_end_bearing', risk: 0.88 });
  });

  it('ignores non-finite or unknown component keys and returns null when empty', () => {
    expect(findHighestRiskComponent({})).toBeNull();
    expect(findHighestRiskComponent({ unknown_part: 0.99, stator: Number.NaN })).toBeNull();
  });

  it('shifts camera target when exploded view is active', () => {
    const assembled = resolveCameraGoal('drive_end_bearing', false);
    const exploded = resolveCameraGoal('drive_end_bearing', true);
    expect(exploded.target[0]).toBeGreaterThan(assembled.target[0]);
    expect(resolveCameraGoal(null, false)).toEqual(OVERVIEW_CAMERA_GOAL);
    expect(isInternalTwinPart('drive_end_bearing')).toBe(true);
    expect(isInternalTwinPart('stator')).toBe(false);
  });
});
