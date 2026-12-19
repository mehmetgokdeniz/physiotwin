import { useState, type ReactElement } from 'react';
import { useI18n } from '../../i18n/useI18n';

export interface HeatmapComparisonViewerProps {
  heatmapUrl: string | null;
  score: number;
  isAnomaly: boolean;
}

export function HeatmapComparisonViewer({
  heatmapUrl,
  score,
  isAnomaly
}: HeatmapComparisonViewerProps): ReactElement {
  const { t } = useI18n();
  const [opacity, setOpacity] = useState<number>(85);

  return (
    <section className="rounded-lg border border-subtle bg-surface p-4">
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">{t.visual.heatmapTitle}</h2>
          <p className="text-xs text-[var(--pt-text-secondary)]">{t.visual.thresholdNote}</p>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-mono ${
            isAnomaly
              ? 'border-red-500/40 bg-red-500/10 text-red-500'
              : 'border-emerald-500/40 bg-emerald-500/10 text-emerald-500'
          }`}
        >
          {t.visual.scoreLabel} {score.toFixed(2)} ·{' '}
          {isAnomaly ? t.visual.anomaly : t.visual.healthy}
        </span>
      </div>

      <div className="flex h-64 items-center justify-center overflow-hidden rounded-md border border-subtle bg-elevated">
        {heatmapUrl !== null ? (
          <img
            src={heatmapUrl}
            alt="PatchCore anomaly segmentation mask"
            style={{ opacity: opacity / 100 }}
            className="h-full w-full object-contain"
          />
        ) : (
          <p className="text-xs text-[var(--pt-text-secondary)]">{t.visual.emptyPrompt}</p>
        )}
      </div>

      <div className="mt-3 flex items-center gap-3 text-xs">
        <label htmlFor="mask-opacity" className="text-[var(--pt-text-secondary)]">
          {t.visual.maskOpacity}
        </label>
        <input
          id="mask-opacity"
          type="range"
          min={10}
          max={100}
          value={opacity}
          onChange={(e) => setOpacity(Number(e.target.value))}
          className="flex-1"
        />
        <span className="tabular-mono">{opacity}%</span>
      </div>
    </section>
  );
}
