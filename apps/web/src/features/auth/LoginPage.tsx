import { useState, type ReactElement } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import {
  LoginRequestSchema,
  type LoginRequest,
  type LoginResponse
} from '@physiotwin/shared';
import { ApiClientError, apiRequest } from '../../api/client';
import { LanguageToggle } from '../../components/ui/LanguageToggle';
import { useI18n } from '../../i18n/useI18n';
import { useAuthStore } from '../../stores/auth.store';
import { useThemeStore } from '../../stores/theme.store';

export function LoginPage(): ReactElement {
  const { t } = useI18n();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const setSession = useAuthStore((s) => s.setSession);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting }
  } = useForm<LoginRequest>({
    resolver: zodResolver(LoginRequestSchema)
  });

  const onSubmit = async (values: LoginRequest): Promise<void> => {
    setErrorMessage(null);
    try {
      const response = await apiRequest<LoginResponse>(
        '/auth/login',
        {
          method: 'POST',
          body: JSON.stringify(values)
        },
        false
      );
      setSession(response.accessToken, response.user);
      navigate('/', { replace: true });
    } catch (err: unknown) {
      if (err instanceof ApiClientError) {
        setErrorMessage(`${err.code}: ${err.message}`);
      } else {
        setErrorMessage(t.login.unexpectedError);
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas px-4">
      <div className="absolute right-4 top-4 flex items-center gap-2">
        <LanguageToggle />
        <button
          type="button"
          onClick={toggleTheme}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-subtle bg-surface px-2.5 text-xs font-medium hover:border-strong"
          aria-label={t.common.toggleTheme}
        >
          {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          <span>{theme === 'dark' ? t.common.light : t.common.dark}</span>
        </button>
      </div>

      <div className="w-full max-w-sm rounded-lg border border-subtle bg-surface p-6">
        <div className="mb-5 flex items-center gap-2.5">
          <span className="h-3 w-3 rounded-sm bg-brand" aria-hidden="true" />
          <div>
            <h1 className="text-lg font-semibold leading-tight">PhysioTwin</h1>
            <p className="text-xs text-[var(--pt-text-secondary)]">{t.login.subtitle}</p>
          </div>
        </div>

        {errorMessage !== null && (
          <div
            role="alert"
            className="mb-4 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs text-red-700 dark:text-red-400"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-3.5" noValidate>
          <div>
            <label htmlFor="email" className="mb-1 block text-xs font-medium">
              {t.login.email}
            </label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="w-full rounded-md border border-subtle bg-elevated px-3 py-2 text-sm focus:border-brand focus:outline-none"
              placeholder="operator@physiotwin.local"
            />
            {errors.email !== undefined && (
              <p className="mt-1 text-xs text-red-500">{errors.email.message}</p>
            )}
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-xs font-medium">
              {t.login.password}
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register('password')}
              className="w-full rounded-md border border-subtle bg-elevated px-3 py-2 text-sm focus:border-brand focus:outline-none"
              placeholder="••••••••••••"
            />
            {errors.password !== undefined && (
              <p className="mt-1 text-xs text-red-500">{errors.password.message}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-md bg-brand py-2 text-sm font-medium text-white hover:bg-brand-hover disabled:opacity-60"
          >
            {isSubmitting ? t.login.signingIn : t.login.signIn}
          </button>
        </form>
      </div>
    </div>
  );
}
