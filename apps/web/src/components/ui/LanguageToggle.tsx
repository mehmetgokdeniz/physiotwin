import type { ReactElement } from 'react';
import type { AppLanguage } from '../../stores/preferences.store';
import { useI18n } from '../../i18n/useI18n';

export function LanguageToggle(): ReactElement {
  const { lang, t, setLanguage } = useI18n();

  const btnClass = (code: AppLanguage): string =>
    `rounded px-2 py-0.5 text-[11px] font-semibold transition-colors ${
      lang === code
        ? 'bg-brand text-white'
        : 'text-[var(--pt-text-secondary)] hover:text-[var(--pt-text-primary)]'
    }`;

  return (
    <div
      role="group"
      aria-label={t.common.languageLabel}
      className="inline-flex h-8 items-center rounded-md border border-subtle bg-elevated p-0.5"
    >
      <button type="button" onClick={() => setLanguage('tr')} className={btnClass('tr')}>
        TR
      </button>
      <button type="button" onClick={() => setLanguage('en')} className={btnClass('en')}>
        EN
      </button>
    </div>
  );
}
