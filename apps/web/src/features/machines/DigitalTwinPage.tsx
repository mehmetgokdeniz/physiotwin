import type { ReactElement } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { MachineDetailDto, PredictionDto, SensorReadingDto } from '@physiotwin/shared';
import { apiRequest } from '../../api/client';
import { ComponentInspectorDrawer } from '../../components/twin/ComponentInspectorDrawer';
import { DigitalTwinCanvas } from '../../components/twin/DigitalTwinCanvas';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useMachineRealtime } from '../../hooks/useMachineRealtime';
import { useI18n } from '../../i18n/useI18n';
import { useRealtimeStore } from '../../stores/realtime.store';

export function DigitalTwinPage(): ReactElement {
  const { t } = useI18n();
  const { id } = useParams<{ id: string }>();
  const latencyMs = useRealtimeStore((s) => s.latencyMs);
  const { liveReadings, liveStatus } = useMachineRealtime(id);

  const machineQuery = useQuery({
    queryKey: ['machine-detail', id],
    queryFn: () => apiRequest<MachineDetailDto>(`/machines/${id}`),
    enabled: Boolean(id)
  });

  const historyQuery = useQuery({
    queryKey: ['telemetry', id],
    queryFn: () => apiRequest<SensorReadingDto[]>(`/machines/${id}/telemetry?limit=60`),
    enabled: Boolean(id)
  });

  const predictionsQuery = useQuery({
    queryKey: ['predictions', id],
    queryFn: () => apiRequest<PredictionDto[]>(`/machines/${id}/predictions?limit=1`),
    enabled: Boolean(id)
  });

  if (machineQuery.isLoading) {
    return <p className="text-xs text-[var(--pt-text-secondary)]">{t.twin.loading}</p>;
  }
  const machine = machineQuery.data;
  if (machine === undefined || id === undefined) {
    return <p className="text-xs text-red-500">{t.twin.notFound}</p>;
  }

  const effectiveStatus = liveStatus ?? machine.status;
  const combinedReadings = liveReadings.length > 0 ? liveReadings : (historyQuery.data ?? []);
  const latestPrediction = predictionsQuery.data?.[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] text-[var(--pt-text-secondary)] tabular-mono">
            {machine.code} · {machine.modelType}
          </p>
          <h1 className="text-xl font-semibold">
            {machine.name} — {t.twin.studioSuffix}
          </h1>
        </div>
        <StatusBadge status={effectiveStatus} />
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <DigitalTwinCanvas
            machineStatus={effectiveStatus}
            componentRisk={latestPrediction?.componentRiskJson ?? {}}
            latencyMs={latencyMs}
          />
        </div>
        <div className="lg:col-span-4">
          <ComponentInspectorDrawer
            machineId={id}
            readings={combinedReadings}
            latestPrediction={latestPrediction}
          />
        </div>
      </div>
    </div>
  );
}
