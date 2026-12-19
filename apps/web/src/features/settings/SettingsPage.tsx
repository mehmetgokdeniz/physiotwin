import type { ReactElement } from 'react';
import type { CurrencyCode } from '@physiotwin/shared';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { useI18n } from '../../i18n/useI18n';
import { useAuthStore } from '../../stores/auth.store';
import { usePreferencesStore } from '../../stores/preferences.store';
import { useThemeStore } from '../../stores/theme.store';

export function SettingsPage(): ReactElement {
  const { t } = useI18n();
  const user = useAuthStore((s) => s.user);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const displayCurrency = usePreferencesStore((s) => s.displayCurrency);
  const setDisplayCurrency = usePreferencesStore((s) => s.setDisplayCurrency);

  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-xl font-semibold">{t.settings.title}</h1>

      <section className="rounded-lg border border-subtle bg-surface p-4">
        <h2 className="text-sm font-semibold">{t.settings.profile}</h2>
        <div className="mt-2 space-y-1 text-xs text-[var(--pt-text-secondary)]">
          <p>
            {t.common.name}:{' '}
            <span className="font-medium text-[var(--pt-text-primary)]">{user?.fullName}</span>
          </p>
          <p>
            {t.common.email}:{' '}
            <span className="tabular-mono text-[var(--pt-text-primary)]">{user?.email}</span>
          </p>
          <p>
            {t.common.role}:{' '}
            <span className="tabular-mono text-[var(--pt-text-primary)]">{user?.role}</span>
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-subtle bg-surface p-4">
        <h2 className="text-sm font-semibold">{t.settings.language}</h2>
        <p className="mt-1 text-xs text-[var(--pt-text-secondary)]">{t.settings.languageNote}</p>
        <div className="mt-3">
          <LanguageToggle />
        </div>
      </section>

      <section className="rounded-lg border border-subtle bg-surface p-4">
        <h2 className="text-sm font-semibold">{t.settings.appearance}</h2>
        <div className="mt-3 flex gap-2">
          {(['dark', 'light'] as const).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setTheme(mode)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                theme === mode
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-subtle bg-elevated'
              }`}
            >
              {mode === 'dark' ? t.settings.darkMode : t.settings.lightMode}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-subtle bg-surface p-4">
        <h2 className="text-sm font-semibold">{t.settings.displayCurrency}</h2>
        <p className="mt-1 text-xs text-[var(--pt-text-secondary)]">{t.settings.currencyNote}</p>
        <div className="mt-3 flex gap-2">
          {(['USD', 'TRY', 'EUR'] as CurrencyCode[]).map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => setDisplayCurrency(code)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium tabular-mono ${
                displayCurrency === code
                  ? 'border-brand bg-brand-soft text-brand'
                  : 'border-subtle bg-elevated'
              }`}
            >
              {code}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
