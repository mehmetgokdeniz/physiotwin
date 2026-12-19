import { create } from 'zustand';
import type { CurrencyCode } from '@physiotwin/shared';

export type AppLanguage = 'tr' | 'en';

interface PreferencesState {
  displayCurrency: CurrencyCode;
  language: AppLanguage;
  sidebarCollapsed: boolean;
  setDisplayCurrency: (currency: CurrencyCode) => void;
  setLanguage: (language: AppLanguage) => void;
  toggleLanguage: () => void;
  toggleSidebar: () => void;
}

function readInitialCurrency(): CurrencyCode {
  if (typeof window === 'undefined') {
    return 'USD';
  }
  const saved = window.localStorage.getItem('pt-currency');
  return saved === 'USD' || saved === 'TRY' || saved === 'EUR' ? saved : 'USD';
}

function readInitialLanguage(): AppLanguage {
  if (typeof window === 'undefined') {
    return 'tr';
  }
  const saved = window.localStorage.getItem('pt-language');
  const lang: AppLanguage = saved === 'en' || saved === 'tr' ? saved : 'tr';
  document.documentElement.lang = lang;
  return lang;
}

function persistLanguage(language: AppLanguage): void {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('pt-language', language);
    document.documentElement.lang = language;
  }
}

export const usePreferencesStore = create<PreferencesState>((set) => ({
  displayCurrency: readInitialCurrency(),
  language: readInitialLanguage(),
  sidebarCollapsed: false,
  setDisplayCurrency: (displayCurrency: CurrencyCode): void => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('pt-currency', displayCurrency);
    }
    set({ displayCurrency });
  },
  setLanguage: (language: AppLanguage): void => {
    persistLanguage(language);
    set({ language });
  },
  toggleLanguage: (): void => {
    set((state) => {
      const next: AppLanguage = state.language === 'tr' ? 'en' : 'tr';
      persistLanguage(next);
      return { language: next };
    });
  },
  toggleSidebar: (): void => {
    set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed }));
  }
}));
