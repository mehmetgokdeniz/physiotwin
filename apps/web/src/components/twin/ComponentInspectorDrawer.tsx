import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';
import type { PredictionDto, SensorReadingDto } from '@physiotwin/shared';
import { TelemetryLiveChart } from '../charts/TelemetryLiveChart';
import { TftAttentionHeatmap } from '../charts/TftAttentionHeatmap';
import { useI18n } from '../../i18n/useI18n';
import { useTwinStore } from '../../stores/twin.store';
import { isInternalTwinPart, TWIN_PART_KEYS, type TwinPartKey } from './twin-focus';

export interface ComponentInspectorDrawerProps {
  machineId: string;
  readings: SensorReadingDto[];
  latestPrediction: PredictionDto | undefined;
}

export function ComponentInspectorDrawer({
  machineId,
  readings,
  latestPrediction
}: ComponentInspectorDrawerProps): ReactElement {
  const { t } = useI18n();
  const selected = useTwinStore((s) => s.selectedMeshNode);
  const focusComponent = useTwinStore((s) => s.focusComponent);
  const requestCameraReset = useTwinStore((s) => s.requestCameraReset);
  const latest = readings[readings.length - 1];
  const riskMap = latestPrediction?.componentRiskJson ?? {};

  const partLabel: Record<TwinPartKey, string> = {
    stator: t.twin.partStator,
    drive_end_bearing: t.twin.partBearing,
    rotor_shaft: t.twin.partRotor
  };

  return (
    <aside className="space-y-3 rounded-lg border border-subtle bg-surface p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[var(--pt-text-secondary)]">
            {t.twin.inspectorTitle}
          </p>
          <h2 className="text-sm font-semibold tabular-mono">
            {selected !== null && selected in partLabel
              ? partLabel[selected as TwinPartKey]
              : (selected ?? t.twin.selectNode)}
          </h2>
        </div>
        {selected !== null && (
          <button
            type="button"
            onClick={requestCameraReset}
            className="rounded border border-subtle px-2 py-0.5 text-[11px] hover:border-strong"
          >
            {t.common.clear}
          </button>
        )}
      </div>

      {/* Quick jump to any internal motor part */}
      <div className="grid grid-cols-1 gap-1.5">
        {TWIN_PART_KEYS.map((key) => {
          const pct = Math.round(Math.max(0, Math.min(1, riskMap[key] ?? 0)) * 100);
          const isHigh = pct >= 70;
          const isWarn = pct >= 50 && pct < 70;
          const barClass = isHigh
            ? 'bg-status-critical'
            : isWarn
              ? 'bg-status-warning'
              : 'bg-status-healthy';
          return (
            <button
              key={key}
              type="button"
              onClick={() => focusComponent(key, isInternalTwinPart(key))}
              className={`rounded-md border px-2.5 py-1.5 text-left text-xs transition-colors ${
                selected === key
                  ? 'border-brand bg-brand-soft'
                  : 'border-subtle bg-elevated hover:border-strong'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-medium">{partLabel[key]}</span>
                <span className="font-semibold tabular-mono">{pct}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-surface">
                <div style={{ width: `${pct}%` }} className={`h-full ${barClass}`} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded bg-elevated p-2">
          <p className="text-[10px] text-[var(--pt-text-secondary)]">{t.twin.temp}</p>
          <p className="font-semibold tabular-mono">
            {latest !== undefined ? `${latest.tempC.toFixed(1)}°C` : '—'}
          </p>
        </div>
        <div className="rounded bg-elevated p-2">
          <p className="text-[10px] text-[var(--pt-text-secondary)]">{t.twin.vibRms}</p>
          <p className="font-semibold tabular-mono">
            {latest !== undefined ? `${latest.vibRmsG.toFixed(2)}g` : '—'}
          </p>
        </div>
        <div className="rounded bg-elevated p-2">
          <p className="text-[10px] text-[var(--pt-text-secondary)]">{t.twin.rul}</p>
          <p className="font-semibold tabular-mono">
            {latestPrediction !== undefined ? latestPrediction.predictedRul.toFixed(1) : '—'}
          </p>
        </div>
      </div>

      <TelemetryLiveChart
        title={t.twin.liveTempChart}
        unit="°C"
        valueKey="tempC"
        readings={readings}
        warningThreshold={70}
        criticalThreshold={90}
      />

      {latestPrediction !== undefined && (
        <TftAttentionHeatmap weights={latestPrediction.tftAttentionJson} />
      )}

      <div className="grid grid-cols-2 gap-2 pt-1 text-center text-xs font-medium">
        <Link
          to={`/machines/${machineId}/analytics`}
          className="rounded-md border border-subtle bg-elevated py-1.5 hover:border-strong"
        >
          {t.twin.deepAnalytics}
        </Link>
        <Link
          to={`/machines/${machineId}/visual`}
          className="rounded-md border border-subtle bg-elevated py-1.5 hover:border-strong"
        >
          {t.twin.patchCoreVisual}
        </Link>
        <Link
          to="/tickets"
          className="col-span-2 rounded-md bg-brand py-1.5 text-white hover:bg-brand-hover"
        >
          {t.twin.openTickets}
        </Link>
      </div>
    </aside>
  );
}
