import { useEffect, useRef, type ReactElement } from 'react';
import * as echarts from 'echarts';
import type { ShapDriver } from '@physiotwin/shared';
import { useI18n } from '../../i18n/useI18n';
import { useThemeStore } from '../../stores/theme.store';

export interface ShapWaterfallChartProps {
  drivers: ShapDriver[];
}

export function ShapWaterfallChart({ drivers }: ShapWaterfallChartProps): ReactElement {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement | null>(null);
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    if (ref.current === null) {
      return;
    }
    const chart = echarts.init(ref.current);
    const isDark = theme === 'dark';
    const textColor = isDark ? '#94A3B8' : '#475569';
    const splitColor = isDark ? '#243049' : '#D7DFEB';

    chart.setOption({
      backgroundColor: 'transparent',
      title: {
        text: t.analytics.shapTitle,
        textStyle: { color: textColor, fontSize: 12 }
      },
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 150, right: 20, top: 34, bottom: 24 },
      xAxis: {
        type: 'value',
        axisLabel: { color: textColor, fontSize: 10 },
        splitLine: { lineStyle: { color: splitColor } }
      },
      yAxis: {
        type: 'category',
        data: drivers.map((d) => d.label),
        axisLabel: { color: textColor, fontSize: 11 }
      },
      series: [
        {
          type: 'bar',
          data: drivers.map((d) => ({
            value: d.contribution,
            itemStyle: { color: d.contribution >= 0 ? '#EF4444' : '#10B981' }
          }))
        }
      ]
    });

    const onResize = (): void => chart.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      chart.dispose();
    };
  }, [drivers, theme, t.analytics.shapTitle]);

  return (
    <div
      ref={ref}
      className="h-56 w-full rounded-lg border border-subtle bg-surface p-2"
      aria-label="SHAP risk waterfall chart"
    />
  );
}
