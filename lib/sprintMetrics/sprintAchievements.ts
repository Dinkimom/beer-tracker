/**
 * Ачивки спринта: чистые правила над фактами метрик и пивскором.
 * Выдаются только закрытому спринту; у идущего все «не получены» — это список того, к чему идти.
 */

import type { BeerScore } from './beerScore';
import type { BoardSprintMetrics, SprintMetricsRecord, SprintMetricsSummary } from './sprintMetricsTypes';

import { summarizeSprintFacts } from './aggregateSprintMetrics';
import { computeBeerScore } from './beerScore';

export type SprintAchievementKey =
  | 'bottomsUp'
  | 'cycleRecord'
  | 'dryLaw'
  | 'evenPour'
  | 'flowRecord'
  | 'noFoam'
  | 'streak';

export interface SprintAchievement {
  earned: boolean;
  key: SprintAchievementKey;
  /** Числа для подписи полученной ачивки. */
  values: Record<string, number>;
}

/** Ответ GET /api/sprints/[sprintId]/score. */
export interface SprintBeerScoreResponse {
  achievements: SprintAchievement[];
  score: BeerScore | null;
  /** Спринт, которому посчитан скор: название и конец — для окна итогов. */
  sprint: { endDate: string; name: string } | null;
  /** `pending` — факты спринта ещё считаются, повторить запрос; `unavailable` — спринт не начался или вне окна истории. */
  state: 'pending' | 'ready' | 'unavailable';
}

/** Ачивки за процесс не выдаются спринту, где закрыто меньше этой доли взятого на старте. */
const MIN_DELIVERY_PERCENT = 70;
/** «Ровный налив»: не больше этой доли сделанного закрыто в последней пятой части спринта. */
const EVEN_POUR_MAX_LATE_PERCENT = 30;
/** «Серия»: спринтов подряд и кружек в каждом. */
const STREAK_SPRINTS = 3;
const STREAK_MIN_GLASSES = 4;
/** Рекорды: минимум прошлых спринтов со значением, иначе сравнивать не с чем. */
const RECORD_MIN_HISTORY = 3;
/** Рекорд времени цикла: минимум закрытых задач с историей статусов в спринте. */
const CYCLE_RECORD_MIN_SAMPLE = 3;

interface AchievementContext {
  /** Закрытые спринты до этого, от новых к старым. */
  previous: SprintMetricsRecord[];
  previousSummaries: SprintMetricsSummary[];
  record: SprintMetricsRecord;
  scopeHistoryAvailable: boolean;
  score: BeerScore;
  summary: SprintMetricsSummary;
}

function summaryOf(record: SprintMetricsRecord): SprintMetricsSummary {
  return summarizeSprintFacts({ facts: record.facts, goals: record.goals, open: record.open });
}

function delivered(summary: SprintMetricsSummary): boolean {
  return (summary.sayDoPercent ?? 0) >= MIN_DELIVERY_PERCENT;
}

function locked(key: SprintAchievementKey): SprintAchievement {
  return { earned: false, key, values: {} };
}

function bottomsUp({ summary }: AchievementContext): SprintAchievement {
  const committed = summary.committed.count;
  const earned = committed > 0 && summary.committedDone.count === committed;
  return { earned, key: 'bottomsUp', values: { committed } };
}

function dryLaw({ summary }: AchievementContext): SprintAchievement {
  const earned = summary.committed.count > 0 && summary.added.count === 0 && delivered(summary);
  return { earned, key: 'dryLaw', values: {} };
}

function noFoam({ summary }: AchievementContext): SprintAchievement {
  const earned = summary.carryOver?.count === 0 && delivered(summary);
  return { earned, key: 'noFoam', values: {} };
}

function evenPour({ score, summary }: AchievementContext): SprintAchievement {
  const rhythm = score.components.find((component) => component.key === 'rhythm');
  const latePercent = rhythm?.gap == null ? rhythm?.values.latePercent : undefined;
  if (latePercent == null) return locked('evenPour');
  return {
    earned: latePercent <= EVEN_POUR_MAX_LATE_PERCENT && delivered(summary),
    key: 'evenPour',
    values: { latePercent },
  };
}

/** Сколько спринтов подряд, считая этот, набрали 4+ кружки. */
function streak(context: AchievementContext, history: SprintMetricsRecord[]): SprintAchievement {
  let count = 0;
  if (context.score.glasses >= STREAK_MIN_GLASSES) {
    count = 1;
    for (const record of context.previous) {
      const { glasses } = computeBeerScore({
        history,
        record,
        scopeHistoryAvailable: context.scopeHistoryAvailable,
      });
      if (glasses < STREAK_MIN_GLASSES) break;
      count += 1;
    }
  }
  return { earned: count >= STREAK_SPRINTS, key: 'streak', values: { count } };
}

function flowRecord({ previousSummaries, summary }: AchievementContext): SprintAchievement {
  const percent = summary.flowEfficiencyPercent;
  const past = previousSummaries
    .map((item) => item.flowEfficiencyPercent)
    .filter((value): value is number => value != null);
  if (percent == null || past.length < RECORD_MIN_HISTORY) return locked('flowRecord');
  return { earned: percent > Math.max(...past), key: 'flowRecord', values: { percent, sprints: past.length } };
}

function cycleRecord({ previousSummaries, summary }: AchievementContext): SprintAchievement {
  const cycle = summary.cycleTime;
  const past = previousSummaries
    .map((item) => item.cycleTime?.p50Days)
    .filter((value): value is number => value != null);
  if (cycle == null || cycle.sampleSize < CYCLE_RECORD_MIN_SAMPLE || past.length < RECORD_MIN_HISTORY) {
    return locked('cycleRecord');
  }
  return {
    earned: cycle.p50Days < Math.min(...past),
    key: 'cycleRecord',
    values: { days: Math.round(cycle.p50Days * 10) / 10, sprints: past.length },
  };
}

/** Порядок показа. «Сухой закон» без истории состава спринта (Jira) получить нельзя — его в списке нет. */
function achievementKeys(scopeHistoryAvailable: boolean): SprintAchievementKey[] {
  const keys: SprintAchievementKey[] = [
    'bottomsUp',
    'dryLaw',
    'noFoam',
    'evenPour',
    'streak',
    'flowRecord',
    'cycleRecord',
  ];
  return scopeHistoryAvailable ? keys : keys.filter((key) => key !== 'dryLaw');
}

function computeSprintAchievements(input: {
  history: SprintMetricsRecord[];
  record: SprintMetricsRecord;
  scopeHistoryAvailable: boolean;
  score: BeerScore;
}): SprintAchievement[] {
  const keys = achievementKeys(input.scopeHistoryAvailable);
  if (input.record.open) return keys.map(locked);

  const startMs = Date.parse(input.record.startDate);
  const previous = input.history
    .filter((item) => !item.open && Date.parse(item.startDate) < startMs)
    .sort((a, b) => Date.parse(b.startDate) - Date.parse(a.startDate));
  const context: AchievementContext = {
    previous,
    previousSummaries: previous.map(summaryOf),
    record: input.record,
    scopeHistoryAvailable: input.scopeHistoryAvailable,
    score: input.score,
    summary: summaryOf(input.record),
  };
  const rules: Record<SprintAchievementKey, () => SprintAchievement> = {
    bottomsUp: () => bottomsUp(context),
    cycleRecord: () => cycleRecord(context),
    dryLaw: () => dryLaw(context),
    evenPour: () => evenPour(context),
    flowRecord: () => flowRecord(context),
    noFoam: () => noFoam(context),
    streak: () => streak(context, input.history),
  };
  return keys.map((key) => rules[key]());
}

/** Скор и ачивки спринта из метрик доски: остальные спринты — история для сравнения. */
export function buildSprintBeerScoreResponse(
  metrics: BoardSprintMetrics,
  sprintId: number,
  scopeHistoryAvailable: boolean
): SprintBeerScoreResponse {
  const record = metrics.records.find((item) => item.sprintId === sprintId);
  if (!record) {
    return {
      achievements: [],
      score: null,
      sprint: null,
      state: metrics.pending > 0 ? 'pending' : 'unavailable',
    };
  }
  const history = metrics.records;
  const score = computeBeerScore({ history, record, scopeHistoryAvailable });
  return {
    achievements: computeSprintAchievements({ history, record, scopeHistoryAvailable, score }),
    score,
    sprint: { endDate: record.endDate, name: record.name },
    state: 'ready',
  };
}
