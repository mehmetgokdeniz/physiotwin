import type { ReactElement } from 'react';
import {
  Bell,
  BookOpen,
  Cpu,
  LayoutDashboard,
  LogOut,
  Moon,
  PanelLeft,
  Settings,
  Sliders,
  Sun,
  Users,
  Wrench
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import type { CurrencyCode } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { useI18n } from '../../i18n/useI18n';
import { useAuthStore } from '../../stores/auth.store';
import { usePreferencesStore } from '../../stores/preferences.store';
import { useRealtimeStore } from '../../stores/realtime.store';
import { useThemeStore } from '../../stores/theme.store';
import { LanguageToggle } from '../ui/LanguageToggle';

export function AppShell(): ReactElement {
  const { t } = useI18n();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const wsConnected = useRealtimeStore((s) => s.connected);
  const wsLatencyMs = useRealtimeStore((s) => s.latencyMs);
  const collapsed = usePreferencesStore((s) => s.sidebarCollapsed);
  const toggleSidebar = usePreferencesStore((s) => s.toggleSidebar);
  const displayCurrency = usePreferencesStore((s) => s.displayCurrency);
  const setDisplayCurrency = usePreferencesStore((s) => s.setDisplayCurrency);
  const user = useAuthStore((s) => s.user);
  const clearSession = useAuthStore((s) => s.clearSession);
  const navigate = useNavigate();

  const handleLogout = async (): Promise<void> => {
    try {
      await apiRequest<void>('/auth/logout', { method: 'POST' }, false);
    } finally {
      clearSession();
      navigate('/login');
    }
  };

  const navClass = ({ isActive }: { isActive: boolean }): string =>
    `flex items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-brand-soft text-brand'
        : 'text-[var(--pt-text-secondary)] hover:bg-elevated hover:text-[var(--pt-text-primary)]'
    }`;

  return (
    <div className="flex min-h-screen bg-canvas text-[var(--pt-text-primary)]">
      <aside
        className={`flex flex-col border-r border-subtle bg-surface transition-all ${
          collapsed ? 'w-[60px]' : 'w-[220px]'
        }`}
      >
        <div className="flex h-12 items-center justify-between border-b border-subtle px-3">
          {!collapsed && (
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-brand" aria-hidden="true" />
              <span className="text-sm font-semibold tracking-tight">PhysioTwin</span>
            </div>
          )}
          <button
            type="button"
            onClick={toggleSidebar}
            className="rounded p-1 text-[var(--pt-text-secondary)] hover:bg-elevated"
            aria-label={t.common.toggleSidebar}
          >
            <PanelLeft className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-2">
          <NavLink to="/" end className={navClass}>
            <LayoutDashboard className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.fleetCenter}</span>}
          </NavLink>
          <NavLink to="/alerts" className={navClass}>
            <Bell className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.alerts}</span>}
          </NavLink>
          <NavLink to="/tickets" className={navClass}>
            <Wrench className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.tickets}</span>}
          </NavLink>
          <NavLink to="/knowledge" className={navClass}>
            <BookOpen className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.knowledge}</span>}
          </NavLink>
          {user?.role === 'SYSTEM_ADMIN' && (
            <>
              <NavLink to="/admin/machines" className={navClass}>
                <Cpu className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{t.nav.machines}</span>}
              </NavLink>
              <NavLink to="/admin/thresholds" className={navClass}>
                <Sliders className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{t.nav.thresholds}</span>}
              </NavLink>
              <NavLink to="/admin/users" className={navClass}>
                <Users className="h-4 w-4 shrink-0" />
                {!collapsed && <span>{t.nav.usersAudit}</span>}
              </NavLink>
            </>
          )}
          <NavLink to="/settings" className={navClass}>
            <Settings className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.settings}</span>}
          </NavLink>
        </nav>

        <div className="border-t border-subtle p-2">
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-[13px] font-medium text-[var(--pt-text-secondary)] hover:bg-elevated hover:text-red-400"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{t.nav.signOut}</span>}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex h-12 items-center justify-between border-b border-subtle bg-surface px-4">
          <div className="flex items-center gap-2 text-xs text-[var(--pt-text-secondary)]">
            <span
              className={`h-2 w-2 rounded-full ${wsConnected ? 'bg-status-healthy' : 'bg-status-offline'}`}
              aria-hidden="true"
            />
            <span className="tabular-mono">
              {wsConnected && wsLatencyMs !== null
                ? `WS ${wsLatencyMs} ms · UTC`
                : 'UTC · v0.1.0'}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <LanguageToggle />
            <select
              value={displayCurrency}
              onChange={(e) => setDisplayCurrency(e.target.value as CurrencyCode)}
              aria-label={t.common.currencyLabel}
              className="h-8 rounded-md border border-subtle bg-elevated px-2 text-xs font-medium tabular-mono"
            >
              <option value="USD">USD</option>
              <option value="TRY">TRY</option>
              <option value="EUR">EUR</option>
            </select>
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-subtle bg-elevated px-2.5 text-xs font-medium hover:border-strong"
              aria-label={t.common.toggleTheme}
            >
              {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              <span>{theme === 'dark' ? t.common.light : t.common.dark}</span>
            </button>
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-subtle bg-elevated text-[var(--pt-text-secondary)]"
              aria-label={t.nav.alerts}
            >
              <Bell className="h-3.5 w-3.5" />
            </span>
            {user !== null && (
              <span className="hidden rounded-md border border-subtle bg-elevated px-2.5 py-1 text-xs font-medium sm:inline">
                {user.fullName} ({user.role})
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 p-5">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
