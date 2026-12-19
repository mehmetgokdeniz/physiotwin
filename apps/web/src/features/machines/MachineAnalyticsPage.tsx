import type { ReactElement } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { PredictionDto, SensorReadingDto } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { ShapWaterfallChart } from '../../components/charts/ShapWaterfallChart';
import { TelemetryLiveChart } from '../../components/charts/TelemetryLiveChart';
import { TftAttentionHeatmap } from '../../components/charts/TftAttentionHeatmap';
import { useI18n } from '../../i18n/useI18n';
import { formatCentsDisplay } from '../../lib/format';
import { useAuthStore } from '../../stores/auth.store';
import { usePreferencesStore } from '../../stores/preferences.store';

export function MachineAnalyticsPage(): ReactElement {
  const { t } = useI18n();
  const { id } = useParams<{ id: string }>();
  const role = useAuthStore((s) => s.user?.role);
  const currency = usePreferencesStore((s) => s.displayCurrency);
  const canViewCosts = role === 'MAINTENANCE_ENGINEER' || role === 'SYSTEM_ADMIN';

  const telemetryQuery = useQuery({
    queryKey: ['telemetry', id],
    queryFn: () => apiRequest<SensorReadingDto[]>(`/machines/${id}/telemetry?limit=120`),
    enabled: Boolean(id)
  });

  const predictionsQuery = useQuery({
    queryKey: ['predictions', id],
    queryFn: () => apiRequest<PredictionDto[]>(`/machines/${id}/predictions?limit=20`),
    enabled: Boolean(id)
  });

  const latest = predictionsQuery.data?.[0];

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">{t.analytics.title}</h1>

      {latest !== undefined && (
        <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-subtle bg-surface p-3">
            <p className="text-[11px] uppercase text-[var(--pt-text-secondary)]">
              {t.analytics.predictedRul}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-mono">{latest.predictedRul.toFixed(1)}</p>
          </div>
          <div className="rounded-lg border border-subtle bg-surface p-3">
            <p className="text-[11px] uppercase text-[var(--pt-text-secondary)]">
              {t.analytics.physicsResidual}
            </p>
            <p className="mt-1 text-2xl font-bold tabular-mono">{latest.physicsResidual.toFixed(2)}</p>
          </div>
          <div className="rounded-lg border border-subtle bg-surface p-3">
            <p className="text-[11px] uppercase text-[var(--pt-text-secondary)]">
              {t.analytics.driftStatus}
            </p>
            <p className="mt-1 text-sm font-semibold tabular-mono">{latest.driftFlag}</p>
          </div>
          {canViewCosts && (
            <div className="rounded-lg border border-subtle bg-surface p-3">
              <p className="text-[11px] uppercase text-[var(--pt-text-secondary)]">
                {t.analytics.optimalCost}
              </p>
              <p className="mt-1 text-lg font-bold tabular-mono">
                {formatCentsDisplay(latest.optimalTotalCostCents ?? undefined, currency)}
              </p>
            </div>
          )}
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <TelemetryLiveChart
          title={t.analytics.tempChart}
          unit="°C"
          valueKey="tempC"
          readings={telemetryQuery.data ?? []}
          warningThreshold={70}
          criticalThreshold={90}
        />
        <TelemetryLiveChart
          title={t.analytics.vibChart}
          unit="g"
          valueKey="vibRmsG"
          readings={telemetryQuery.data ?? []}
          warningThreshold={1.8}
          criticalThreshold={3.5}
        />
      </div>

      {latest !== undefined && (
        <div className="grid gap-4 lg:grid-cols-2">
          <TftAttentionHeatmap weights={latest.tftAttentionJson} />
          <ShapWaterfallChart drivers={latest.shapJson} />
        </div>
      )}
    </div>
  );
}
