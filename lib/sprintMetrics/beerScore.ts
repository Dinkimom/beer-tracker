/**
 * Пивскор спринта: 0–100 очков из фактов метрик, 20 очков — кружка.
 * Правила — docs/BUSINESS_RULES.md (R3). Чистые функции: сервер, демо и тесты считают одинаково.
 */

import type {
  BoardSprintMetrics,
  SprintIssueFact,
  SprintMetricsRecord,
  SprintMetricsSummary,
} from './sprintMetricsTypes';

import { summarizeSprintFacts } from './aggregateSprintMetrics';

export const BEER_SCORE_MAX_GLASSES = 5;
const POINTS_PER_GLASS = 20;

export type BeerScoreComponentKey = 'flow' | 'goals' | 'rhythm' | 'sayDo' | 'scope' | 'testing';

/** Почему компонент без очков: `noGoals` — штраф (вес остаётся), остальные — компонент исключён. */
type BeerScoreGap = 'noData' | 'noGoals' | 'noHistory' | 'noScopeHistory';

export interface BeerScoreComponent {
  gap: BeerScoreGap | null;
  key: BeerScoreComponentKey;
  /** Максимум очков компонента после перераспределения весов; 0 — компонент исключён. */
  maxPoints: number;
  points: number;
  /** Числа для подписи (проценты, штуки) — свои у каждого компонента. */
  values: Record<string, number>;
}

export interface BeerScore {
  components: BeerScoreComponent[];
  /** 0–5 с шагом 0,1. */
  glasses: number;
  /** `forecast` — спринт идёт, объём пересчитан по темпу; `tooEarly` — прошло слишком мало. */
  status: 'final' | 'forecast' | 'tooEarly';
  /** 0–100. */
  total: number;
}

const WEIGHTS: Record<BeerScoreComponentKey, number> = {
  flow: 10,
  goals: 30,
  rhythm: 10,
  sayDo: 30,
  scope: 10,
  testing: 10,
};
const COMPONENT_ORDER: BeerScoreComponentKey[] = ['goals', 'sayDo', 'testing', 'scope', 'flow', 'rhythm'];

/** До этой доли рабочего времени спринта прогноз не строится: темп ещё ни о чём не говорит. */
const FORECAST_MIN_ELAPSED = 0.15;
/** Изменение объёма (добавлено + снято к взятому на старте), при котором стабильность — 0. */
const SCOPE_CHURN_ZERO = 0.5;
/** Эффективность потока: спринтов истории для медианы и минимум значений в ней. */
const FLOW_HISTORY_SPRINTS = 5;
const FLOW_HISTORY_MIN = 2;
/** Ниже этой доли своей медианы эффективность даёт 0. */
const FLOW_RATIO_ZERO = 0.5;
/** Ритм: «конец спринта» — последняя пятая часть; доля закрытого в ней от полного балла до нуля. */
const RHYTHM_LATE_FROM = 0.8;
const RHYTHM_LATE_FULL = 0.3;
const RHYTHM_LATE_ZERO = 0.8;

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface ComponentScore {
  gap: BeerScoreGap | null;
  /** 0–1; null — компонент исключён. */
  share: number | null;
  values: Record<string, number>;
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function excluded(gap: BeerScoreGap, values: Record<string, number> = {}): ComponentScore {
  return { gap, share: null, values };
}

/** Рабочие (пн–пт, UTC) миллисекунды в интервале. */
function weekdayMs(fromMs: number, toMs: number): number {
  let total = 0;
  for (let dayStart = Math.floor(fromMs / MS_PER_DAY) * MS_PER_DAY; dayStart < toMs; dayStart += MS_PER_DAY) {
    const weekday = new Date(dayStart).getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    total += Math.max(0, Math.min(toMs, dayStart + MS_PER_DAY) - Math.max(fromMs, dayStart));
  }
  return total;
}

/** Доля рабочего времени спринта, прошедшая к `atMs` (0–1). */
export function sprintElapsedShare(startMs: number, endMs: number, atMs: number): number {
  const whole = weekdayMs(startMs, endMs);
  if (whole <= 0) return 1;
  return clamp01(weekdayMs(startMs, Math.min(Math.max(atMs, startMs), endMs)) / whole);
}

/** Объёмный компонент: в открытом спринте сделанное пересчитывается по темпу к концу спринта. */
function volumeScore(percent: number | null, pace: number | null): ComponentScore {
  if (percent == null) return excluded('noData');
  const share = clamp01(percent / 100);
  if (pace == null) return { gap: null, share, values: { percent } };
  const projected = clamp01(share / pace);
  return { gap: null, share: projected, values: { percent, projected: Math.round(100 * projected) } };
}

function goalsScore(summary: SprintMetricsSummary): ComponentScore {
  const { done, total } = summary.goals;
  if (total <= 0) return { gap: 'noGoals', share: 0, values: { done: 0, total: 0 } };
  return { gap: null, share: clamp01(done / total), values: { done, total } };
}

function testingPercent(facts: SprintIssueFact[]): number | null {
  let done = 0;
  let total = 0;
  for (const fact of facts) {
    if (fact.removed) continue;
    total += fact.tpEnd;
    if (fact.done) done += fact.tpEnd;
  }
  return total > 0 ? Math.round((100 * done) / total) : null;
}

function scopeScore(summary: SprintMetricsSummary, scopeHistoryAvailable: boolean): ComponentScore {
  const committed = summary.committed.count;
  const values = { added: summary.added.count, committed, removed: summary.removed.count };
  if (!scopeHistoryAvailable) return excluded('noScopeHistory', values);
  if (committed <= 0) return excluded('noData', values);
  const churn = (values.added + values.removed) / committed;
  return { gap: null, share: clamp01(1 - churn / SCOPE_CHURN_ZERO), values };
}

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  const upper = sorted[middle] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[middle - 1] ?? upper) + upper) / 2;
}

/** Эффективность потока последних закрытых спринтов до `record` (новые первыми). */
function flowHistory(record: SprintMetricsRecord, history: SprintMetricsRecord[]): number[] {
  const startMs = Date.parse(record.startDate);
  return history
    .filter((item) => !item.open && Date.parse(item.startDate) < startMs)
    .sort((a, b) => Date.parse(b.startDate) - Date.parse(a.startDate))
    .slice(0, FLOW_HISTORY_SPRINTS)
    .map((item) => summarizeSprintFacts({ facts: item.facts, goals: item.goals, open: false }).flowEfficiencyPercent)
    .filter((percent): percent is number => percent != null);
}

function flowScore(summary: SprintMetricsSummary, previous: number[]): ComponentScore {
  const percent = summary.flowEfficiencyPercent;
  if (percent == null) return excluded('noData');
  if (previous.length < FLOW_HISTORY_MIN) return excluded('noHistory', { percent });
  const base = median(previous);
  const values = { median: Math.round(base), percent };
  if (base <= 0) return { gap: null, share: 1, values };
  return { gap: null, share: clamp01((percent / base - FLOW_RATIO_ZERO) / (1 - FLOW_RATIO_ZERO)), values };
}

function rhythmScore(facts: SprintIssueFact[]): ComponentScore {
  let late = 0;
  let total = 0;
  for (const fact of facts) {
    if (!fact.done || fact.doneShare == null) continue;
    // Вес — SP задачи; у задач без оценки — единица, чтобы они не выпадали.
    const weight = fact.spEnd > 0 ? fact.spEnd : 1;
    total += weight;
    if (fact.doneShare >= RHYTHM_LATE_FROM) late += weight;
  }
  if (total <= 0) return excluded('noData');
  const lateShare = late / total;
  return {
    gap: null,
    share: clamp01((RHYTHM_LATE_ZERO - lateShare) / (RHYTHM_LATE_ZERO - RHYTHM_LATE_FULL)),
    values: { latePercent: Math.round(100 * lateShare) },
  };
}

/**
 * Очки за процесс (объём, поток, ритм) умножаются на долю сделанного из взятого:
 * ровный спринт, в котором ничего не закрыто, не награждается. Множитель меньше 100% — в `values.delivered`.
 */
function scaledByDelivery(score: ComponentScore, delivered: number): ComponentScore {
  if (score.share == null || delivered >= 1) return score;
  return {
    ...score,
    share: score.share * delivered,
    values: { ...score.values, delivered: Math.round(100 * delivered) },
  };
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Вес исключённых компонентов делится между остальными пропорционально их весам. */
function toComponents(scores: Record<BeerScoreComponentKey, ComponentScore>): BeerScoreComponent[] {
  const includedWeight = COMPONENT_ORDER.reduce(
    (sum, key) => sum + (scores[key].share == null ? 0 : WEIGHTS[key]),
    0
  );
  return COMPONENT_ORDER.map((key) => {
    const { gap, share, values } = scores[key];
    const maxPoints = share == null || includedWeight <= 0 ? 0 : (100 * WEIGHTS[key]) / includedWeight;
    return { gap, key, maxPoints: round1(maxPoints), points: round1(maxPoints * (share ?? 0)), values };
  });
}

interface BeerScoreInput {
  /** Другие спринты доски — для медианы эффективности потока. */
  history: SprintMetricsRecord[];
  record: SprintMetricsRecord;
  /** false — трекер не отдаёт историю поля «спринт» (Jira): стабильность объёма не считается. */
  scopeHistoryAvailable: boolean;
}

export function computeBeerScore(input: BeerScoreInput): BeerScore {
  const { record } = input;
  const elapsed = record.open
    ? sprintElapsedShare(Date.parse(record.startDate), Date.parse(record.endDate), Date.parse(record.computedAt))
    : null;
  if (elapsed != null && elapsed < FORECAST_MIN_ELAPSED) {
    return { components: [], glasses: 0, status: 'tooEarly', total: 0 };
  }
  const summary = summarizeSprintFacts({ facts: record.facts, goals: record.goals, open: record.open });
  const sayDo = volumeScore(summary.sayDoPercent, elapsed);
  const delivered = sayDo.share ?? 1;
  const components = toComponents({
    flow: scaledByDelivery(flowScore(summary, flowHistory(record, input.history)), delivered),
    goals: goalsScore(summary),
    rhythm: scaledByDelivery(rhythmScore(record.facts), delivered),
    sayDo,
    scope: scaledByDelivery(scopeScore(summary, input.scopeHistoryAvailable), delivered),
    testing: volumeScore(testingPercent(record.facts), elapsed),
  });
  const total = Math.round(components.reduce((sum, component) => sum + component.points, 0));
  return {
    components,
    glasses: Math.round(total / (POINTS_PER_GLASS / 10)) / 10,
    status: elapsed == null ? 'final' : 'forecast',
    total,
  };
}

/** Ответ GET /api/sprints/[sprintId]/score. */
export interface SprintBeerScoreResponse {
  score: BeerScore | null;
  /** `pending` — факты спринта ещё считаются, повторить запрос; `unavailable` — спринт не начался или вне окна истории. */
  state: 'pending' | 'ready' | 'unavailable';
}

/** Скор спринта из метрик доски: остальные спринты — история для сравнения. */
export function buildSprintBeerScoreResponse(
  metrics: BoardSprintMetrics,
  sprintId: number,
  scopeHistoryAvailable: boolean
): SprintBeerScoreResponse {
  const record = metrics.records.find((item) => item.sprintId === sprintId);
  if (!record) return { score: null, state: metrics.pending > 0 ? 'pending' : 'unavailable' };
  return {
    score: computeBeerScore({ history: metrics.records, record, scopeHistoryAvailable }),
    state: 'ready',
  };
}
