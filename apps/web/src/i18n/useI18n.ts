import { usePreferencesStore, type AppLanguage } from '../stores/preferences.store';
import { MESSAGES, type TranslationDict } from './messages';

export interface UseI18nResult {
  lang: AppLanguage;
  t: TranslationDict;
  setLanguage: (language: AppLanguage) => void;
  toggleLanguage: () => void;
}

export function useI18n(): UseI18nResult {
  const lang = usePreferencesStore((s) => s.language);
  const setLanguage = usePreferencesStore((s) => s.setLanguage);
  const toggleLanguage = usePreferencesStore((s) => s.toggleLanguage);
  return { lang, t: MESSAGES[lang], setLanguage, toggleLanguage };
}
