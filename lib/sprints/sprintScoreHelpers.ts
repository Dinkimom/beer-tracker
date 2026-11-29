import type { SprintTaskCompletionRules } from '@/lib/sprints/sprintTaskCompletion';
import type { Task } from '@/types';

import { getTaskStoryPoints, getTaskTestPoints, isOriginalTask } from '@/lib/pointsUtils';
import { isTaskCompleted } from '@/lib/sprints/sprintTaskCompletion';

/** Объём спринта «сделано / всего» по SP и TP. */
interface SprintCompletionScope {
  completedSP: number;
  completedTP: number;
  totalScopeSP: number;
  totalScopeTP: number;
}

type SprintScopeTask = Pick<
  Task,
  | 'hideTestPointsByIntegration'
  | 'id'
  | 'originalStatus'
  | 'originalStatusId'
  | 'status'
  | 'statusTypeKey'
  | 'storyPoints'
  | 'team'
  | 'testPoints'
>;

function finitePoints(value: number): number {
  return Number.isFinite(value) ? value : 0;
}

/**
 * Единый подсчёт объёма спринта для плиток (сайдбар, бёрндаун):
 * только оригинальные задачи (без QA-фантомов), без целей спринта, дробные SP/TP без округления;
 * «сделано» — правила завершения организации (SP и TP раздельно).
 */
export function computeSprintCompletionScope(
  tasks: readonly SprintScopeTask[],
  goalIds: ReadonlySet<string>,
  rules?: SprintTaskCompletionRules | null
): SprintCompletionScope {
  const scope: SprintCompletionScope = {
    completedSP: 0,
    completedTP: 0,
    totalScopeSP: 0,
    totalScopeTP: 0,
  };
  for (const task of tasks) {
    if (!isOriginalTask(task) || goalIds.has(task.id)) continue;
    const sp = finitePoints(getTaskStoryPoints(task));
    const tp = finitePoints(getTaskTestPoints(task));
    scope.totalScopeSP += sp;
    scope.totalScopeTP += tp;
    if (isTaskCompleted(task, rules)) scope.completedSP += sp;
    if (isTaskCompleted(task, rules)) scope.completedTP += tp;
  }
  return scope;
}
