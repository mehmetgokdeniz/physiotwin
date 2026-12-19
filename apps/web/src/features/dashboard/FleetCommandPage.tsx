import { useState, type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Cpu, Factory } from 'lucide-react';
import type {
  MachineDto,
  MachineStatus,
  PaginatedResponse,
  ProductionLineDto
} from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useI18n } from '../../i18n/useI18n';
import { formatCentsDisplay } from '../../lib/format';
import { usePreferencesStore } from '../../stores/preferences.store';

const STATUS_FILTERS: Array<MachineStatus | 'ALL'> = [
  'ALL',
  'HEALTHY',
  'WARNING',
  'CRITICAL',
  'SENSOR_DRIFT',
  'OFFLINE'
];

export function FleetCommandPage(): ReactElement {
  const { t } = useI18n();
  const [lineId, setLineId] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<MachineStatus | 'ALL'>('ALL');
  const currency = usePreferencesStore((s) => s.displayCurrency);

  const linesQuery = useQuery({
    queryKey: ['production-lines'],
    queryFn: () => apiRequest<PaginatedResponse<ProductionLineDto>>('/production-lines?limit=50')
  });

  const params = new URLSearchParams({ limit: '50' });
  if (lineId !== 'ALL') params.set('lineId', lineId);
  if (statusFilter !== 'ALL') params.set('status', statusFilter);

  const machinesQuery = useQuery({
    queryKey: ['machines', lineId, statusFilter],
    queryFn: () => apiRequest<PaginatedResponse<MachineDto>>(`/machines?${params.toString()}`)
  });

  const items = machinesQuery.data?.items ?? [];
  const countBy = (s: MachineStatus): number => items.filter((m) => m.status === s).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">{t.fleet.title}</h1>
        <span className="text-xs text-[var(--pt-text-secondary)] tabular-mono">
          {machinesQuery.data?.total ?? 0} {t.fleet.monitoredSuffix}
        </span>
      </div>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: t.fleet.total, value: items.length, color: 'text-[var(--pt-text-primary)]' },
          { label: t.status.HEALTHY, value: countBy('HEALTHY'), color: 'text-status-healthy' },
          { label: t.status.WARNING, value: countBy('WARNING'), color: 'text-status-warning' },
          { label: t.status.CRITICAL, value: countBy('CRITICAL'), color: 'text-status-critical' },
          { label: t.status.SENSOR_DRIFT, value: countBy('SENSOR_DRIFT'), color: 'text-status-drift' }
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-lg border border-subtle bg-surface p-3">
            <p className="text-[11px] font-medium uppercase tracking-wide text-[var(--pt-text-secondary)]">
              {kpi.label}
            </p>
            <p className={`mt-1 text-2xl font-bold tabular-mono ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setLineId('ALL')}
          className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium ${
            lineId === 'ALL' ? 'border-brand bg-brand-soft text-brand' : 'border-subtle bg-surface'
          }`}
        >
          <Factory className="h-3 w-3" /> {t.fleet.allLines}
        </button>
        {linesQuery.data?.items.map((line) => (
          <button
            key={line.id}
            type="button"
            onClick={() => setLineId(line.id)}
            className={`rounded-full border px-3 py-1 text-xs font-medium ${
              lineId === line.id
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-subtle bg-surface'
            }`}
          >
            {line.code} ({line.machineCount ?? 0})
          </button>
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`rounded-md border px-2.5 py-1 text-[11px] font-medium tabular-mono ${
              statusFilter === st
                ? 'border-brand bg-brand-soft text-brand'
                : 'border-subtle bg-elevated text-[var(--pt-text-secondary)]'
            }`}
          >
            {st === 'ALL' ? t.common.all : t.status[st]}
          </button>
        ))}
      </div>

      {machinesQuery.isLoading ? (
        <div className="rounded-lg border border-subtle bg-surface p-6 text-xs text-[var(--pt-text-secondary)]">
          {t.fleet.loadingMachines}
        </div>
      ) : machinesQuery.isError ? (
        <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-xs text-red-500">
          {t.fleet.loadError}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-subtle bg-surface p-10 text-center">
          <Cpu className="mb-2 h-6 w-6 text-[var(--pt-text-muted)]" />
          <p className="text-sm font-medium">{t.fleet.emptyTitle}</p>
          <p className="mt-1 text-xs text-[var(--pt-text-secondary)]">{t.fleet.emptySubtitle}</p>
        </div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {items.map((machine) => (
            <article key={machine.id} className="rounded-lg border border-subtle bg-surface p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-[var(--pt-text-secondary)] tabular-mono">
                    {machine.code} · {machine.modelType}
                  </p>
                  <h2 className="mt-0.5 text-sm font-semibold">{machine.name}</h2>
                </div>
                <StatusBadge status={machine.status} />
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-subtle pt-3 text-xs">
                <div>
                  <dt className="text-[var(--pt-text-secondary)]">{t.fleet.mqttTopicKey}</dt>
                  <dd className="tabular-mono">{machine.mqttTopicKey}</dd>
                </div>
                <div>
                  <dt className="text-[var(--pt-text-secondary)]">{t.fleet.twinAsset}</dt>
                  <dd className="tabular-mono">
                    {machine.glbStorageKey !== null ? t.fleet.attached : t.fleet.missing}
                  </dd>
                </div>
                {machine.downtimeCostCents !== undefined && (
                  <div className="col-span-2">
                    <dt className="text-[var(--pt-text-secondary)]">{t.fleet.downtimeCostHr}</dt>
                    <dd className="tabular-mono font-medium">
                      {formatCentsDisplay(machine.downtimeCostCents, currency)}
                    </dd>
                  </div>
                )}
              </dl>
              <div className="mt-3 flex gap-2 border-t border-subtle pt-3 text-[11px] font-medium">
                <Link
                  to={`/machines/${machine.id}/twin`}
                  className="flex-1 rounded bg-brand py-1 text-center text-white hover:bg-brand-hover"
                >
                  {t.fleet.twin3d}
                </Link>
                <Link
                  to={`/machines/${machine.id}/analytics`}
                  className="flex-1 rounded border border-subtle bg-elevated py-1 text-center hover:border-strong"
                >
                  {t.fleet.analytics}
                </Link>
                <Link
                  to={`/machines/${machine.id}/visual`}
                  className="flex-1 rounded border border-subtle bg-elevated py-1 text-center hover:border-strong"
                >
                  {t.fleet.visual}
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
