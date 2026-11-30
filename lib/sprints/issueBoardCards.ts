/**
 * Карточка задачи на доске спринта Beer Tracker — её позиция и стрелки приложения (`task_links`).
 * Задача ушла из спринта — карточка с его доски уходит (docs/BUSINESS_RULES.md, K4 и K8): одно правило
 * для планера, бэклога, завершения спринта и агента. Связи задач в трекере не трогаются.
 */

import type { IssueTrackerProviderClient } from '@/lib/issueTrackerProvider/types';

import { apiCache } from '@/lib/cache';
import { notifySprintRealtime } from '@/lib/realtime/notifySprintRealtime';
import { isTrackerSprintIssuesFrozen } from '@/lib/trackerApi/sprintIssuesCache';

import { deleteTaskLinksForTask } from './taskLinksRepository';
import { deleteTaskPosition } from './taskPositionsRepository';

/**
 * Закрытый спринт помним недолго: задача, прошедшая много спринтов, иначе на каждый перенос запрашивала
 * бы у трекера статус каждого из них. Открытые не кэшируем — их закрытие должно быть видно сразу.
 */
const CLOSED_SPRINT_TTL_SECONDS = 10 * 60;

async function isSprintClosed(
  issueTracker: Pick<IssueTrackerProviderClient, 'getSprint' | 'organizationId'>,
  sprintId: number
): Promise<boolean> {
  const cacheKey = `sprint-closed:${issueTracker.organizationId}:${sprintId}`;
  if (apiCache.get<boolean>(cacheKey)) {
    return true;
  }
  try {
    const closed = isTrackerSprintIssuesFrozen((await issueTracker.getSprint(sprintId)).status);
    if (closed) {
      apiCache.set(cacheKey, true, CLOSED_SPRINT_TTL_SECONDS);
    }
    return closed;
  } catch {
    return true;
  }
}

/** Закрытые спринты из списка; спринт, статус которого трекер не отдал, считаем закрытым — его не чистим. */
export async function closedSprintIdsOf(
  issueTracker: Pick<IssueTrackerProviderClient, 'getSprint' | 'organizationId'>,
  sprintIds: readonly number[]
): Promise<Set<number>> {
  const closed = await Promise.all(sprintIds.map((sprintId) => isSprintClosed(issueTracker, sprintId)));
  return new Set(sprintIds.filter((_, index) => closed[index]));
}

/** Убрать карточку задачи с досок спринтов и сообщить открытым вкладкам. */
export async function clearIssueCards(input: {
  issueKey: string;
  organizationId: string;
  request: Request;
  sprintIds: readonly number[];
}): Promise<void> {
  const { issueKey, organizationId } = input;
  for (const sprintId of input.sprintIds) {
    await deleteTaskPosition({ organizationId, sprintId, taskId: issueKey });
    await deleteTaskLinksForTask({ organizationId, sprintId, taskId: issueKey });
    notifySprintRealtime(input.request, organizationId, sprintId, ['positions', 'links']);
  }
}
