import type { FeatureLanesDocument } from './types';
import type { SprintBeerScoreResponse } from './types';
import type { RetroBoard } from '@/lib/retro/retroBoardShared';
import type { AssigneeVelocityResponse } from '@/lib/sprints/assigneeVelocity';
import type {
  SprintLinksResponse,
  SprintPositionsResponse,
  SprintTasksResponse,
  TaskLink,
  TaskPosition,
} from '@/types';
import type { SprintInfo } from '@/types/tracker';

import { shiftSprintCard } from '@/lib/quarterlyPlans/quarterlyPlanSprintSync';
import {
  normalizePlanPatchPositionPreview,
  type PlanPatchPositionPreview,
} from '@/lib/sprints/sprintPlanPatchPositionPreview';
import {
  normalizeSwimlaneCardLayer,
  type SwimlaneCardLayer,
  type SwimlaneCardLayerWrite,
} from '@/lib/swimlane/swimlaneCardLayers';

import { getPlannerBeerTrackerApi } from '../plannerBeerTrackerApiOverride';

import { reportTrackerSyncFailures } from './trackerSyncFailures';

export interface SprintPlanAnchor {
  anchoredAt: string;
  assigneeId: string;
  duration: number;
  segments: Array<{ duration: number; startDay: number; startPart: number }> | null;
  startDay: number;
  startPart: number;
  taskId: string;
}

/**
 * Якоря плана: положение задачи в момент перехода в работу.
 */
export async function fetchSprintPlanAnchors(sprintId: number): Promise<SprintPlanAnchor[]> {
  try {
    const { data }: { data: { planAnchors?: SprintPlanAnchor[] } } =
      await getPlannerBeerTrackerApi().get(`/sprints/${sprintId}/positions`);
    return data.planAnchors ?? [];
  } catch (error) {
    console.error(`Failed to fetch plan anchors for sprint ${sprintId}:`, error);
    throw error;
  }
}

/**
 * Получает позиции задач в спринте
 */
export async function fetchPlanPatchPositionPreviews(
  sprintId: number
): Promise<PlanPatchPositionPreview[]> {
  const { data }: { data: { planPatchPreviews?: unknown[] } } = await getPlannerBeerTrackerApi().get(
    `/sprints/${sprintId}/positions`
  );
  const previews: PlanPatchPositionPreview[] = [];
  for (const item of data.planPatchPreviews ?? []) {
    const preview = normalizePlanPatchPositionPreview(item);
    if (preview) {
      previews.push(preview);
    }
  }
  return previews;
}

/** Ручные слои карточек свимлейна (приходят вместе с позициями). */
export async function fetchSprintLaneLayers(sprintId: number): Promise<SwimlaneCardLayer[]> {
  const { data }: { data: { laneLayers?: unknown[] } } = await getPlannerBeerTrackerApi().get(
    `/sprints/${sprintId}/positions`
  );
  const layers: SwimlaneCardLayer[] = [];
  for (const item of data.laneLayers ?? []) {
    const layer = normalizeSwimlaneCardLayer(item);
    if (layer) {
      layers.push(layer);
    }
  }
  return layers;
}

export async function saveSprintLaneLayers(
  sprintId: number,
  layers: readonly SwimlaneCardLayerWrite[]
): Promise<void> {
  if (layers.length === 0) {
    return;
  }
  await getPlannerBeerTrackerApi().put(`/sprints/${sprintId}/lane-layers`, { layers });
}

export async function fetchSprintPositions(sprintId: number): Promise<TaskPosition[]> {
  try {
    const { data }: { data: SprintPositionsResponse } = await getPlannerBeerTrackerApi().get(
      `/sprints/${sprintId}/positions`
    );
    return (data.positions || []).map((pos) => ({
      taskId: pos.task_id,
      assignee: pos.assignee_id,
      startDay: pos.start_day,
      startPart: pos.start_part,
      duration: pos.duration,
      plannedStartDay: pos.planned_start_day ?? undefined,
      plannedStartPart: pos.planned_start_part ?? undefined,
      plannedDuration: pos.planned_duration ?? undefined,
      segments: pos.segments?.map((s) => ({
        startDay: s.start_day,
        startPart: s.start_part,
        duration: s.duration,
      })),
    }));
  } catch (error) {
    console.error(`Failed to fetch positions for sprint ${sprintId}:`, error);
    throw error;
  }
}

/**
 * Сохраняет позицию задачи в спринте
 */
export async function saveTaskPosition(
  sprintId: number,
  position: {
    assigneeId: string;
    duration: number;
    devTaskKey?: string;
    isQa?: boolean;
    plannedDuration?: number | null;
    plannedStartDay?: number | null;
    plannedStartPart?: number | null;
    startDay: number;
    startPart: number;
    taskId: string;
    segments?: Array<{ startDay: number; startPart: number; duration: number }>;
  }
): Promise<boolean> {
  try {
    const { data } = await getPlannerBeerTrackerApi().post(`/sprints/${sprintId}/positions`, position);
    reportTrackerSyncFailures(data);
    return true;
  } catch (error) {
    console.error(`Failed to save position for task ${position.taskId}:`, error);
    return false;
  }
}

/**
 * Батч сохранение позиций задач в спринте
 * Позволяет сохранить множество позиций одним запросом
 */
export async function saveTaskPositionsBatch(
  sprintId: number,
  positions: Array<{
    assigneeId: string;
    devTaskKey?: string;
    duration: number;
    isQa?: boolean;
    plannedDuration?: number | null;
    plannedStartDay?: number | null;
    plannedStartPart?: number | null;
    startDay: number;
    startPart: number;
    taskId: string;
    segments?: Array<{ startDay: number; startPart: number; duration: number }>;
  }>
): Promise<{ count: number; success: boolean }> {
  try {
    const { data } = await getPlannerBeerTrackerApi().post(
      `/sprints/${sprintId}/positions/batch`,
      { positions }
    );
    reportTrackerSyncFailures(data);
    return { success: true, count: data.count || positions.length };
  } catch (error) {
    console.error(`Failed to save batch positions for sprint ${sprintId}:`, error);
    throw error;
  }
}

/**
 * Сдвигает карточки спринта так, чтобы каждая начиналась в рабочий день `startDay` (синхронизация с квартальным
 * планом, QK9): отрезки едут вместе, длина, исполнитель, QA и плановая позиция не меняются. Позиции берутся
 * свежими с сервера и сохраняются одним батчем — с той же синхронизацией в трекер, что перенос на доске.
 * Возвращает, сколько карточек сдвинуто: задачи без карточки на этой доске пропускаются.
 */
export async function shiftSprintCards(
  sprintId: number,
  moves: ReadonlyArray<{ startDay: number; taskId: string }>
): Promise<number> {
  const { data } = await getPlannerBeerTrackerApi().get<SprintPositionsResponse>(`/sprints/${sprintId}/positions`);
  const byTask = new Map((data.positions ?? []).map((row) => [row.task_id, row]));
  const positions = moves.flatMap(({ startDay, taskId }) => {
    const row = byTask.get(taskId);
    if (!row) return [];
    const shifted = shiftSprintCard(
      {
        duration: row.duration,
        segments: row.segments?.map((segment) => ({
          duration: segment.duration,
          startDay: segment.start_day,
          startPart: segment.start_part,
        })),
        startDay: row.start_day,
        startPart: row.start_part,
      },
      startDay
    );
    return [
      {
        assigneeId: row.assignee_id,
        duration: shifted.duration,
        isQa: row.is_qa ?? false,
        plannedDuration: row.planned_duration ?? null,
        plannedStartDay: row.planned_start_day ?? null,
        plannedStartPart: row.planned_start_part ?? null,
        ...(shifted.segments ? { segments: shifted.segments } : {}),
        startDay: shifted.startDay,
        startPart: shifted.startPart,
        taskId,
      },
    ];
  });
  if (positions.length > 0) await saveTaskPositionsBatch(sprintId, positions);
  return positions.length;
}

/**
 * Загружает позиции по всем указанным спринтам одним запросом.
 * Возвращает массив массивов в том же порядке, что и sprintIds.
 */

/**
 * Получает связи задач в спринте
 */
export async function fetchSprintLinks(sprintId: number): Promise<TaskLink[]> {
  try {
    const { data }: { data: SprintLinksResponse } = await getPlannerBeerTrackerApi().get(
      `/sprints/${sprintId}/links`,
      { headers: { 'Cache-Control': 'no-cache' } }
    );
    return (data.links || []).map((link) => ({
      id: link.id,
      fromTaskId: link.from_task_id,
      toTaskId: link.to_task_id,
      fromAnchor: link.from_anchor as 'bottom' | 'left' | 'right' | 'top' | undefined,
      toAnchor: link.to_anchor as 'bottom' | 'left' | 'right' | 'top' | undefined,
    }));
  } catch (error) {
    console.error(`Failed to fetch links for sprint ${sprintId}:`, error);
    throw error;
  }
}

/**
 * Сохраняет связь между задачами в спринте
 */
export async function saveTaskLink(
  sprintId: number,
  link: {
    fromAnchor?: string | null;
    fromTaskId: string;
    id: string;
    toAnchor?: string | null;
    toTaskId: string;
  }
): Promise<boolean> {
  try {
    await getPlannerBeerTrackerApi().post(`/sprints/${sprintId}/links`, link);
    return true;
  } catch (error) {
    console.error(`Failed to save link ${link.id}:`, error);
    return false;
  }
}

/**
 * Батч сохранение связей между задачами в спринте
 * Позволяет сохранить множество связей одним запросом
 */
export async function saveTaskLinksBatch(
  sprintId: number,
  links: Array<{
    fromAnchor?: string | null;
    fromTaskId: string;
    id: string;
    toAnchor?: string | null;
    toTaskId: string;
  }>
): Promise<{ count: number; success: boolean }> {
  try {
    const { data } = await getPlannerBeerTrackerApi().post(
      `/sprints/${sprintId}/links/batch`,
      { links }
    );
    return { success: true, count: data.count || links.length };
  } catch (error) {
    console.error(`Failed to save batch links for sprint ${sprintId}:`, error);
    throw error;
  }
}

/**
 * Удаляет связь между задачами в спринте
 */
export async function deleteTaskLink(sprintId: number, linkId: string): Promise<boolean> {
  try {
    await getPlannerBeerTrackerApi().delete(`/sprints/${sprintId}/links?linkId=${linkId}`);
    return true;
  } catch (error) {
    console.error(`Failed to delete link ${linkId}:`, error);
    return false;
  }
}

/**
 * Обновляет статус спринта
 */
export async function updateSprintStatus(
  sprintId: number,
  status: 'archived' | 'draft' | 'in_progress' | 'released',
  version?: number
): Promise<{ error?: string; sprint?: SprintInfo; success: boolean }> {
  try {
    const { data: result } = await getPlannerBeerTrackerApi().patch(
      `/sprints/${sprintId}/status`,
      { status, version }
    );
    return { success: true, sprint: result.sprint };
  } catch (error) {
    console.error(`Failed to update sprint ${sprintId} status:`, error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

/**
 * Получает задачи спринта.
 * @param statusFilter — для вкладки «Занятость»: all | active | completed (опционально)
 */
export async function fetchSprintTasks(
  sprintId: number,
  boardId?: number,
  statusFilter?: 'active' | 'all' | 'completed',
  options?: { refresh?: boolean; skipSnapshots?: boolean }
): Promise<SprintTasksResponse> {
  try {
    const params = new URLSearchParams({ sprintId: String(sprintId) });
    if (boardId != null) params.set('boardId', String(boardId));
    if (statusFilter && statusFilter !== 'all') params.set('statusFilter', statusFilter);
    if (options?.refresh) params.set('refresh', '1');
    if (options?.skipSnapshots) params.set('skipSnapshots', '1');
    const { data } = await getPlannerBeerTrackerApi().get(`/tracker?${params.toString()}`);
    return data;
  } catch (error) {
    console.error(`Failed to fetch tasks for sprint ${sprintId}:`, error);
    throw error;
  }
}

/**
 * Удаляет позицию задачи в спринте
 */
export async function deleteTaskPosition(
  sprintId: number,
  taskId: string,
  options?: { devTaskKey?: string; isQa?: boolean }
): Promise<boolean> {
  try {
    const params = new URLSearchParams({ taskId });
    if (options?.isQa) {
      params.set('isQa', '1');
    }
    if (options?.devTaskKey) {
      params.set('devTaskKey', options.devTaskKey);
    }
    const { data } = await getPlannerBeerTrackerApi().delete(
      `/sprints/${sprintId}/positions?${params.toString()}`
    );
    reportTrackerSyncFailures(data);
    return true;
  } catch (error) {
    console.error(`Failed to delete position for task ${taskId} in sprint ${sprintId}:`, error);
    return false;
  }
}

/**
 * Очищает все позиции в спринте
 */
export async function clearSprintPositions(sprintId: number): Promise<boolean> {
  try {
    await getPlannerBeerTrackerApi().delete(`/sprints/${sprintId}/positions/clear`);
    return true;
  } catch (error) {
    console.error(`Failed to clear positions in sprint ${sprintId}:`, error);
    return false;
  }
}

/**
 * Очищает все связи в спринте
 */
export async function clearSprintLinks(sprintId: number): Promise<boolean> {
  try {
    await getPlannerBeerTrackerApi().delete(`/sprints/${sprintId}/links/clear`);
    return true;
  } catch (error) {
    console.error(`Failed to clear links in sprint ${sprintId}:`, error);
    return false;
  }
}

/**
 * Пивскор спринта. Ошибка запроса — «недоступен», а не падение панели.
 */
export async function fetchSprintScore(sprintId: number, boardId: number): Promise<SprintBeerScoreResponse> {
  try {
    const { data } = await getPlannerBeerTrackerApi().get<SprintBeerScoreResponse>(
      `/sprints/${sprintId}/score`,
      { params: { boardId } }
    );
    return {
      achievements: data?.achievements ?? [],
      score: data?.score ?? null,
      sprint: data?.sprint ?? null,
      state: data?.state ?? 'unavailable',
    };
  } catch (error) {
    console.error(`Failed to fetch sprint score for sprint ${sprintId}:`, error);
    return { achievements: [], score: null, sprint: null, state: 'unavailable' };
  }
}

/** Средний велосити исполнителей по закрытым спринтам (до трёх id). */
export async function fetchAssigneeVelocity(
  sprintIds: number[]
): Promise<AssigneeVelocityResponse> {
  const { data } = await getPlannerBeerTrackerApi().get<AssigneeVelocityResponse>(
    '/sprints/assignee-velocity',
    { params: { sprintIds: sprintIds.join(',') } }
  );
  return {
    byAssignee: data?.byAssignee ?? {},
    byName: data?.byName ?? {},
    sprintCount: data?.sprintCount ?? 0,
  };
}

export async function fetchFeatureLanes(sprintId: number): Promise<FeatureLanesDocument | null> {
  try {
    const { data } = await getPlannerBeerTrackerApi().get<{ lanes: FeatureLanesDocument | null }>(
      `/sprints/${sprintId}/feature-lanes`
    );
    return data?.lanes ?? null;
  } catch (error) {
    console.error(`Failed to fetch feature lanes for sprint ${sprintId}:`, error);
    throw error;
  }
}

export async function fetchRetroBoard(sprintId: number): Promise<RetroBoard | null> {
  const { data } = await getPlannerBeerTrackerApi().get<{ board: RetroBoard | null }>(
    `/sprints/${sprintId}/retro`
  );
  return data?.board ?? null;
}

export async function saveRetroBoard(
  sprintId: number,
  board: RetroBoard,
  base: RetroBoard | null
): Promise<RetroBoard> {
  const { data } = await getPlannerBeerTrackerApi().put<{ board?: RetroBoard }>(
    `/sprints/${sprintId}/retro`,
    { base, board }
  );
  return data.board ?? board;
}

/** Возвращает документ после слияния на сервере (`base` — версия, от которой правила вкладка). */
export async function saveFeatureLanes(
  sprintId: number,
  lanes: FeatureLanesDocument,
  base?: FeatureLanesDocument
): Promise<FeatureLanesDocument | null> {
  try {
    const { data } = await getPlannerBeerTrackerApi().put<{ lanes?: FeatureLanesDocument }>(
      `/sprints/${sprintId}/feature-lanes`,
      base ? { ...lanes, base } : lanes
    );
    return data?.lanes ?? null;
  } catch (error) {
    console.error(`Failed to save feature lanes for sprint ${sprintId}:`, error);
    throw error;
  }
}

export { fetchBacklog, fetchBurndownData } from './sprintsApiBurndownBacklog';
export { approveAllPendingSprintComments, approveSprintComment, createSprintDiagramComment, createSprintImageComment, deleteComment, fetchSprintCommentDiagram, fetchSprintComments, moveSprintComments, rejectAllPendingSprintComments, saveComment, saveSprintCommentDiagram, toggleCommentReaction } from './sprintsApiComments';
