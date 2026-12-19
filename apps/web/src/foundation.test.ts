import { describe, expect, it } from 'vitest';
import { MACHINE_STATUS_STYLES } from './components/ui/StatusBadge';
import { useThemeStore } from './stores/theme.store';

describe('apps/web foundation', () => {
  it('maps SENSOR_DRIFT to distinct violet dashed style instead of red', () => {
    expect(MACHINE_STATUS_STYLES.SENSOR_DRIFT.badgeClass).toContain('violet');
    expect(MACHINE_STATUS_STYLES.SENSOR_DRIFT.badgeClass).toContain('border-dashed');
    expect(MACHINE_STATUS_STYLES.CRITICAL.badgeClass).toContain('red');
  });

  it('defaults theme store to dark mode and toggles cleanly', () => {
    expect(useThemeStore.getState().theme).toBe('dark');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('light');
    useThemeStore.getState().toggleTheme();
    expect(useThemeStore.getState().theme).toBe('dark');
  });
});
