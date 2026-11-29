'use client';

import type { BurndownDayChangelogItem } from '../hooks/useBurndownChartData';
import type { BurndownChartDataPoint } from './BurndownAreaChart';

import { createContext, useContext } from 'react';

type MetricType = 'SP' | 'TP';

type TranslateFn = (key: string, params?: Record<string, number | string>) => string;

/** Общее для тултипов диаграммы: оформление и закреплённая кликом точка (её тултип остаётся на экране). */
interface BurndownChartTooltipContextValue {
  changelogTypeLabels: Record<string, string>;
  locale: string;
  pinnedMetricType: MetricType;
  pinnedPoint: BurndownChartDataPoint | null;
  /** Где кликнули — там и стоит закреплённый тултип. */
  pinnedPosition: { x: number; y: number } | null;
  t: TranslateFn;
  theme: 'dark' | 'light';
  clearPinned: () => void;
}

export const BurndownChartTooltipContext = createContext<BurndownChartTooltipContextValue | null>(
  null
);

export function useBurndownChartTooltipContext(): BurndownChartTooltipContextValue {
  const value = useContext(BurndownChartTooltipContext);
  if (!value) {
    throw new Error('BurndownChartTooltipContext is missing');
  }
  return value;
}

export type { BurndownDayChangelogItem, MetricType, TranslateFn };
