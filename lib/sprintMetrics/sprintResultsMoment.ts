/**
 * Момент выдачи: итоги закрытого спринта показываются сами один раз — пока спринт свежий.
 */

import type { SprintBeerScoreResponse } from './sprintAchievements';

/** Сколько дней после конца спринта его итоги ещё показываются сами. */
const RESULTS_FRESH_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;
/** Сколько спринтов помнить как показанные. */
const SEEN_LIMIT = 50;

type SprintResultsVerdict = 'fair' | 'good' | 'great' | 'weak';

/** Итог спринта словом — по числу кружек. */
export function sprintResultsVerdict(glasses: number): SprintResultsVerdict {
  if (glasses >= 4.5) return 'great';
  if (glasses >= 3.5) return 'good';
  if (glasses >= 2.5) return 'fair';
  return 'weak';
}

/** Итоги показываются сами: скор итоговый, спринт закончился недавно и его итоги ещё не показывали. */
export function shouldAnnounceSprintResults(input: {
  nowMs: number;
  response: SprintBeerScoreResponse | undefined;
  seenSprintIds: number[];
  sprintId: number;
}): boolean {
  const { response } = input;
  if (response?.score?.status !== 'final' || response.sprint == null) return false;
  if (input.seenSprintIds.includes(input.sprintId)) return false;
  const endMs = Date.parse(response.sprint.endDate);
  return Number.isFinite(endMs) && input.nowMs - endMs <= RESULTS_FRESH_DAYS * DAY_MS;
}

export function markSprintResultsSeen(seenSprintIds: number[], sprintId: number): number[] {
  return [...seenSprintIds.filter((id) => id !== sprintId), sprintId].slice(-SEEN_LIMIT);
}
