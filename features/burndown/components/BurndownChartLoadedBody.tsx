'use client';

import type { BurndownChartDataPoint } from './BurndownAreaChart';
import type { BurndownTileMetrics } from './BurndownChartMetricsPanel';

import { useI18n } from '@/contexts/LanguageContext';

import { BurndownAreaChart } from './BurndownAreaChart';
import { BurndownChartMetricsPanel } from './BurndownChartMetricsPanel';
import { BurndownChartPinnedTooltipOverlay } from './BurndownChartPinnedTooltipOverlay';
import { BurndownChartSeriesLegend } from './BurndownChartSeriesLegend';
import { useBurndownChartTooltipContext } from './burndownChartTooltipContext';

interface BurndownChartLoadedBodyProps {
  chartData: BurndownChartDataPoint[];
  hideTpInBurndown: boolean;
  metrics: BurndownTileMetrics;
  onPointClick: (payload: BurndownChartDataPoint, metricType: 'SP' | 'TP', event: React.MouseEvent) => void;
}

/** Загруженная диаграмма: плитки, легенда и графики SP и TP. Тему и закреплённую точку графики берут из контекста тултипов. */
export function BurndownChartLoadedBody({
  chartData,
  hideTpInBurndown,
  metrics,
  onPointClick,
}: BurndownChartLoadedBodyProps) {
  const { t } = useI18n();
  const { pinnedMetricType, pinnedPoint, theme } = useBurndownChartTooltipContext();

  return (
    <>
      <BurndownChartMetricsPanel hideTpInBurndown={hideTpInBurndown} metrics={metrics} />
      <BurndownChartSeriesLegend hideTpInBurndown={hideTpInBurndown} />

      <div className="relative flex flex-1 flex-col gap-3">
        <BurndownChartPinnedTooltipOverlay />
        <BurndownAreaChart
          chartData={chartData}
          idealSeriesName={t('burndown.chart.idealLine')}
          pinnedPoint={pinnedMetricType === 'SP' ? pinnedPoint : null}
          remainingSeriesName={t('burndown.chart.remainingSp')}
          theme={theme}
          title={t('burndown.metrics.storyPointsTitle')}
          type="SP"
          onPointClick={onPointClick}
        />
        {!hideTpInBurndown && (
          <BurndownAreaChart
            chartData={chartData}
            idealSeriesName={t('burndown.chart.idealLine')}
            pinnedPoint={pinnedMetricType === 'TP' ? pinnedPoint : null}
            remainingSeriesName={t('burndown.chart.remainingTp')}
            theme={theme}
            title={t('burndown.metrics.testPointsTitle')}
            type="TP"
            onPointClick={onPointClick}
          />
        )}
      </div>
    </>
  );
}
