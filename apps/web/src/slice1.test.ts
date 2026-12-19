import { describe, expect, it } from 'vitest';
import { useAuthStore } from './stores/auth.store';
import { usePreferencesStore } from './stores/preferences.store';

describe('Slice 1 web stores', () => {
  it('stores auth session strictly in memory and clears cleanly', () => {
    const user = {
      id: '11111111-1111-4111-8111-111111111111',
      email: 'tech@physiotwin.local',
      fullName: 'Field Tech',
      role: 'FIELD_TECHNICIAN' as const,
      isActive: true,
      createdAt: '2026-12-19T12:00:00.000Z',
      updatedAt: '2026-12-19T12:00:00.000Z'
    };

    useAuthStore.getState().setSession('access-token-sample', user);
    expect(useAuthStore.getState().accessToken).toBe('access-token-sample');
    expect(useAuthStore.getState().user?.role).toBe('FIELD_TECHNICIAN');

    useAuthStore.getState().clearSession();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
  });

  it('switches display currency and sidebar collapse state', () => {
    usePreferencesStore.getState().setDisplayCurrency('TRY');
    expect(usePreferencesStore.getState().displayCurrency).toBe('TRY');
    usePreferencesStore.getState().setDisplayCurrency('USD');
    expect(usePreferencesStore.getState().displayCurrency).toBe('USD');

    const before = usePreferencesStore.getState().sidebarCollapsed;
    usePreferencesStore.getState().toggleSidebar();
    expect(usePreferencesStore.getState().sidebarCollapsed).toBe(!before);
  });
});
