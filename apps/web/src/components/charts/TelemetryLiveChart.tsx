import { useEffect, useRef, type ReactElement } from 'react';
import * as echarts from 'echarts';
import type { SensorReadingDto } from '@physiotwin/shared';
import { useThemeStore } from '../../stores/theme.store';

export interface TelemetryLiveChartProps {
  title: string;
  unit: string;
  readings: SensorReadingDto[];
  valueKey: 'tempC' | 'vibRmsG' | 'currentA';
  warningThreshold?: number;
  criticalThreshold?: number;
}

const MAX_POINTS = 300;

export function TelemetryLiveChart({
  title,
  unit,
  readings,
  valueKey,
  warningThreshold,
  criticalThreshold
}: TelemetryLiveChartProps): ReactElement {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chartRef = useRef<echarts.ECharts | null>(null);
  const theme = useThemeStore((s) => s.theme);

  useEffect(() => {
    if (containerRef.current === null) {
      return;
    }
    const instance = echarts.init(containerRef.current);
    chartRef.current = instance;
    const onResize = (): void => instance.resize();
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      instance.dispose();
      chartRef.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = chartRef.current;
    if (instance === null) {
      return;
    }
    const sliced = readings.slice(-MAX_POINTS);
    const isDark = theme === 'dark';
    const textColor = isDark ? '#94A3B8' : '#475569';
    const splitLineColor = isDark ? '#243049' : '#D7DFEB';

    const markLineData: Array<{ yAxis: number; lineStyle: { color: string; type: 'dashed' } }> = [];
    if (warningThreshold !== undefined) {
      markLineData.push({ yAxis: warningThreshold, lineStyle: { color: '#F59E0B', type: 'dashed' } });
    }
    if (criticalThreshold !== undefined) {
      markLineData.push({ yAxis: criticalThreshold, lineStyle: { color: '#EF4444', type: 'dashed' } });
    }

    instance.setOption({
      backgroundColor: 'transparent',
      animation: false,
      grid: { left: 48, right: 16, top: 32, bottom: 26 },
      title: { text: `${title} (${unit})`, textStyle: { color: textColor, fontSize: 12 } },
      tooltip: { trigger: 'axis' },
      xAxis: {
        type: 'category',
        data: sliced.map((r) => r.time.slice(11, 23)),
        axisLabel: { color: textColor, fontSize: 10 }
      },
      yAxis: {
        type: 'value',
        axisLabel: { color: textColor, fontSize: 10 },
        splitLine: { lineStyle: { color: splitLineColor } }
      },
      series: [
        {
          type: 'line',
          showSymbol: false,
          smooth: false,
          lineStyle: { color: '#3B82F6', width: 2 },
          data: sliced.map((r) => r[valueKey]),
          ...(markLineData.length > 0 ? { markLine: { silent: true, symbol: 'none', data: markLineData } } : {})
        }
      ]
    });
  }, [readings, title, unit, valueKey, warningThreshold, criticalThreshold, theme]);

  return (
    <div
      ref={containerRef}
      className="h-56 w-full rounded-lg border border-subtle bg-surface p-2"
      aria-label={`${title} live telemetry chart`}
    />
  );
}
