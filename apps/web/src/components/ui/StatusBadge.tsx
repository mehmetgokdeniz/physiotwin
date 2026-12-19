import type { ReactElement } from 'react';
import type { MachineStatus } from '@physiotwin/shared';
import { useI18n } from '../../i18n/useI18n';

interface StatusStyle {
  dotClass: string;
  badgeClass: string;
  label: string;
}

export const MACHINE_STATUS_STYLES: Record<MachineStatus, StatusStyle> = {
  HEALTHY: {
    dotClass: 'bg-status-healthy',
    badgeClass: 'border-emerald-600/40 bg-emerald-500/10 text-emerald-700 dark:border-emerald-500/40 dark:text-emerald-400',
    label: 'HEALTHY'
  },
  WARNING: {
    dotClass: 'bg-status-warning',
    badgeClass: 'border-amber-600/40 bg-amber-500/10 text-amber-800 dark:border-amber-500/40 dark:text-amber-400',
    label: 'WARNING'
  },
  CRITICAL: {
    dotClass: 'bg-status-critical',
    badgeClass: 'border-red-600/40 bg-red-500/10 text-red-700 dark:border-red-500/40 dark:text-red-400',
    label: 'CRITICAL'
  },
  SENSOR_DRIFT: {
    dotClass: 'bg-status-drift',
    badgeClass: 'border-violet-600/50 bg-violet-500/10 text-violet-700 dark:border-violet-500/50 dark:text-violet-400 border-dashed',
    label: 'SENSOR_DRIFT'
  },
  MAINTENANCE: {
    dotClass: 'bg-status-maintenance',
    badgeClass: 'border-cyan-600/40 bg-cyan-500/10 text-cyan-800 dark:border-cyan-500/40 dark:text-cyan-400',
    label: 'MAINTENANCE'
  },
  OFFLINE: {
    dotClass: 'bg-status-offline',
    badgeClass: 'border-slate-500/40 bg-slate-500/10 text-slate-700 dark:border-slate-500/40 dark:text-slate-400',
    label: 'OFFLINE'
  }
};

export interface StatusBadgeProps {
  status: MachineStatus;
}

export function StatusBadge({ status }: StatusBadgeProps): ReactElement {
  const { t } = useI18n();
  const style = MACHINE_STATUS_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide tabular-mono ${style.badgeClass}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dotClass}`} aria-hidden="true" />
      <span>{t.status[status]}</span>
    </span>
  );
}
