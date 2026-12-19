import { describe, expect, it } from 'vitest';
import { MESSAGES } from './messages';
import { usePreferencesStore } from '../stores/preferences.store';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v !== null && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

describe('i18n messages & language store', () => {
  it('keeps TR and EN dictionaries structurally identical', () => {
    const trKeys = collectKeys(MESSAGES.tr as unknown as Record<string, unknown>);
    const enKeys = collectKeys(MESSAGES.en as unknown as Record<string, unknown>);
    expect(trKeys).toEqual(enKeys);
  });

  it('toggles language cleanly between tr and en', () => {
    usePreferencesStore.getState().setLanguage('tr');
    expect(usePreferencesStore.getState().language).toBe('tr');
    usePreferencesStore.getState().toggleLanguage();
    expect(usePreferencesStore.getState().language).toBe('en');
    usePreferencesStore.getState().toggleLanguage();
    expect(usePreferencesStore.getState().language).toBe('tr');
  });
});
