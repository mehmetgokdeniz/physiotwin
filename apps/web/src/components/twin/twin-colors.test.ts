import { describe, expect, it } from 'vitest';
import { useTwinStore } from '../../stores/twin.store';
import { resolveComponentHex, TWIN_COLORS } from './twin-colors';

describe('3D Digital Twin colors & state', () => {
  it('maps risk thresholds accurately and keeps SENSOR_DRIFT violet (INV-05)', () => {
    expect(resolveComponentHex(0.2, 'HEALTHY')).toBe(TWIN_COLORS.healthy);
    expect(resolveComponentHex(0.5, 'WARNING')).toBe(TWIN_COLORS.warning);
    expect(resolveComponentHex(0.85, 'CRITICAL')).toBe(TWIN_COLORS.critical);
    expect(resolveComponentHex(0.95, 'SENSOR_DRIFT')).toBe(TWIN_COLORS.drift);
    expect(resolveComponentHex(0.1, 'OFFLINE')).toBe(TWIN_COLORS.offline);
    expect(resolveComponentHex(0.1, 'MAINTENANCE')).toBe(TWIN_COLORS.maintenance);
  });

  it('clamps invalid risk scores safely', () => {
    expect(resolveComponentHex(Number.NaN, 'HEALTHY')).toBe(TWIN_COLORS.healthy);
    expect(resolveComponentHex(-5, 'HEALTHY')).toBe(TWIN_COLORS.healthy);
    expect(resolveComponentHex(99, 'CRITICAL')).toBe(TWIN_COLORS.critical);
  });

  it('manages selected component drawer and exploded view toggle', () => {
    useTwinStore.getState().selectMeshNode('drive_end_bearing');
    expect(useTwinStore.getState().selectedMeshNode).toBe('drive_end_bearing');
    useTwinStore.getState().selectMeshNode(null);
    expect(useTwinStore.getState().selectedMeshNode).toBeNull();

    const prev = useTwinStore.getState().explodedView;
    useTwinStore.getState().toggleExplodedView();
    expect(useTwinStore.getState().explodedView).toBe(!prev);
  });
});
