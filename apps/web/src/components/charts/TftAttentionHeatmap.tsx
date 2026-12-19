import type { ReactElement } from 'react';
import { useI18n } from '../../i18n/useI18n';

export interface TftAttentionHeatmapProps {
  weights: Record<string, number>;
}

const CHANNEL_COLORS = ['bg-brand', 'bg-status-warning', 'bg-status-drift', 'bg-status-healthy'];

export function TftAttentionHeatmap({ weights }: TftAttentionHeatmapProps): ReactElement {
  const { t } = useI18n();
  const entries = Object.entries(weights).sort((a, b) => b[1] - a[1]);
  const total = entries.reduce((sum, [, v]) => sum + v, 0) || 1;

  return (
    <section className="rounded-lg border border-subtle bg-surface p-4">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--pt-text-secondary)]">
        {t.analytics.tftTitle}
      </h3>
      <div className="mt-3 flex h-5 w-full overflow-hidden rounded-full bg-elevated">
        {entries.map(([channel, value], idx) => {
          const pct = (value / total) * 100;
          return (
            <div
              key={channel}
              style={{ width: `${pct}%` }}
              className={CHANNEL_COLORS[idx % CHANNEL_COLORS.length]}
              title={`${channel}: ${pct.toFixed(1)}%`}
            />
          );
        })}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {entries.map(([channel, value], idx) => (
          <div key={channel} className="flex items-center justify-between rounded bg-elevated px-2.5 py-1.5 text-xs">
            <span className="flex items-center gap-1.5 tabular-mono">
              <span className={`h-2 w-2 rounded-full ${CHANNEL_COLORS[idx % CHANNEL_COLORS.length]}`} />
              {channel}
            </span>
            <span className="font-semibold tabular-mono">{((value / total) * 100).toFixed(1)}%</span>
          </div>
        ))}
      </div>
    </section>
  );
}
