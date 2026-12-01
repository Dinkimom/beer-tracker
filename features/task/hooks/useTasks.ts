'use client';

import type { PlannerIntegrationRulesDto } from '@/lib/trackerIntegration/toPlannerDto';
import type { Task, Developer } from '@/types';
import type { SprintInfo } from '@/types/tracker';
import type { QueryClient } from '@tanstack/react-query';

import { useQuery, useQueryClient } from '@tanstack/react-query';

import { invalidateBacklogQueries } from '@/features/backlog/hooks/useBacklog';
import { useDemoPlannerBoardsQueryScope } from '@/features/board/demoPlannerBoardsQueryScope';
import { reconcileFetchedSprintTasks } from '@/features/task/hooks/pendingTaskStatus';
import { fetchSprintTasks } from '@/lib/beerTrackerApi';
import { isFeatureLaneDraftRowId } from '@/lib/sprints/featureLanesDocument';
import { statusTypeKeyForStatus } from '@/lib/sprints/sprintTaskCompletion';
import { resolvePlannerStatusCategory } from '@/lib/trackerIntegration/resolveStatus';
import { resolveStatusColorKey } from '@/lib/trackerIntegration/statusPalette';
import { mapStatus, trackerStatusDisplayName } from '@/utils/statusMapper';

interface TasksResponse {
  developers: Developer[];
  sprintInfo: SprintInfo | null;
  tasks: Task[];
}

export function patchSprintInfoInTasksQueries(
  queryClient: QueryClient,
  sprintInfo: SprintInfo
): void {
  queryClient.setQueriesData<TasksResponse>(
    {
      predicate: (query) => {
        const key = query.queryKey;
        return (
          (key[0] === 'tasks' && key[1] === sprintInfo.id) ||
          (key[0] === 'tasks' && key[1] === 'demo' && key[2] === sprintInfo.id)
        );
      },
    },
    (old) => {
      if (!old) return old;
      return {
        ...old,
        sprintInfo: {
          ...(old.sprintInfo ?? {}),
          ...sprintInfo,
        },
      };
    }
  );
}

/**
 * Оптимистично обновляет массив `tasks` в кэше `useTasks` той же пары спринт+доска.
 * Если записи в кэше ещё нет — ничего не делает.
 */
export function patchSprintTasksQuery(
  queryClient: QueryClient,
  sprintId: number | null,
  boardId: number | null | undefined,
  patch: Task[] | ((prev: Task[]) => Task[]),
  forDemoPlanner = false
): void {
  if (!sprintId) return;
  const queries = queryClient.getQueryCache().findAll({
    predicate: (query) => isSprintBoardTasksQueryKey(query.queryKey, sprintId, boardId, forDemoPlanner),
  });
  for (const query of queries) {
    queryClient.setQueryData<TasksResponse>(query.queryKey, (old) =>
      applySprintTasksPatch(old, patch)
    );
  }
}

/**
 * Ключ React Query для списка задач спринта (`fetchSprintTasks`).
 * `boardId` нормализуется (`null` вместо `undefined`), чтобы совпадать с `useReloadTasks` и `setQueryData`.
 * `forDemoPlanner` — отдельный ключ кэша на `/demo/planner`, чтобы не смешивать с продуктом при совпадении id.
 */
export function sprintTasksQueryKey(
  sprintId: number | null,
  boardId?: number | null,
  forDemoPlanner = false
) {
  if (forDemoPlanner) {
    return ['tasks', 'demo', sprintId, boardId ?? null] as const;
  }
  return ['tasks', sprintId, boardId ?? null] as const;
}

export function queryKeyTouchesSprintTasks(queryKey: readonly unknown[], sprintId: number): boolean {
  if (queryKey[0] !== 'tasks') {
    return false;
  }
  if (queryKey[1] === sprintId) {
    return true;
  }
  return queryKey[1] === 'demo' && queryKey[2] === sprintId;
}

function isSprintBoardTasksQueryKey(
  queryKey: readonly unknown[],
  sprintId: number,
  boardId: number | null | undefined,
  forDemoPlanner: boolean
): boolean {
  if (!queryKeyTouchesSprintTasks(queryKey, sprintId)) {
    return false;
  }
  const board = boardId ?? null;
  if (forDemoPlanner) {
    return queryKey[1] === 'demo' && queryKey[3] === board;
  }
  return queryKey[1] === sprintId && queryKey[2] === board;
}

function applySprintTasksPatch(
  old: TasksResponse | undefined,
  patch: Task[] | ((prev: Task[]) => Task[])
): TasksResponse | undefined {
  if (!old) {
    return old;
  }
  const nextTasks = typeof patch === 'function' ? patch(old.tasks) : patch;
  return { ...old, tasks: nextTasks };
}

/** Патч статуса задачи во всех кэшах спринта — без refetch Tracker (индекс отстаёт). */
export function patchSprintTaskStatusInQueries(
  queryClient: QueryClient,
  sprintId: number | null,
  issueStatus: { issueKey: string; statusDisplay?: string; statusKey: string }
): void {
  if (!sprintId) {
    return;
  }
  const issueKey = issueStatus.issueKey.trim();
  const statusKey = issueStatus.statusKey.trim();
  if (!issueKey || !statusKey) {
    return;
  }
  const statusDisplay = trackerStatusDisplayName(issueStatus.statusDisplay, statusKey);
  queryClient.setQueriesData<TasksResponse>(
    { predicate: (query) => queryKeyTouchesSprintTasks(query.queryKey, sprintId) },
    (old) => patchTasksResponseStatus(old, issueKey, statusKey, queryClient, statusDisplay)
  );
}

function patchTasksResponseStatus(
  old: TasksResponse | undefined,
  issueKey: string,
  statusKey: string,
  queryClient: QueryClient,
  statusDisplay: string | undefined
): TasksResponse | undefined {
  if (!old?.tasks) {
    return old;
  }
  const rulesEntry = queryClient.getQueriesData<PlannerIntegrationRulesDto>({
    queryKey: ['planner-integration-rules'],
  })[0];
  const plannerRules = rulesEntry?.[1];
  const nextStatusTypeKey = statusTypeKeyForStatus(statusKey, plannerRules?.completion);
  const nextCategory =
    resolvePlannerStatusCategory(statusKey, nextStatusTypeKey, plannerRules) ?? mapStatus(statusKey);
  const nextStatusColorKey = resolveStatusColorKey(
    statusKey,
    undefined,
    plannerRules?.statusOverridesByStatusKey
  );
  let changed = false;
  const tasks = old.tasks.map((task) => {
    if (task.id !== issueKey && task.originalTaskId !== issueKey) {
      return task;
    }
    changed = true;
    return {
      ...task,
      originalStatus: statusKey,
      originalStatusDisplay: statusDisplay,
      status: nextCategory,
      statusColorKey: nextStatusColorKey,
      statusTypeKey: nextStatusTypeKey,
      // Резолюция приходит со следующей загрузкой задачи; вне статуса «завершено» её нет.
      resolution: nextStatusTypeKey === 'done' ? task.resolution : undefined,
    };
  });
  if (!changed) {
    return old;
  }
  return { ...old, tasks };
}

function retainLocalDescriptionOnUpsert(previous: Task, incoming: Task): Task {
  if (incoming.description || !previous.description) {
    return incoming;
  }
  return { ...incoming, description: previous.description };
}

function retainPlannerDraftParentOnUpsert(previous: Task, incoming: Task): Task {
  const previousKey = previous.parent?.id ?? previous.parent?.key;
  if (!previousKey || !isFeatureLaneDraftRowId(previousKey)) {
    return incoming;
  }
  const incomingKey = incoming.parent?.id ?? incoming.parent?.key;
  if (incomingKey && !isFeatureLaneDraftRowId(incomingKey)) {
    return incoming;
  }
  return { ...incoming, parent: previous.parent };
}

function mergeIncomingSprintTask(previous: Task, incoming: Task): Task {
  return retainPlannerDraftParentOnUpsert(
    previous,
    retainLocalDescriptionOnUpsert(previous, incoming)
  );
}

function upsertTaskInTasksResponse(
  old: TasksResponse | undefined,
  task: Task
): TasksResponse | undefined {
  if (!old?.tasks) {
    return old;
  }
  const issueKey = task.id;
  const index = old.tasks.findIndex((row) => row.id === issueKey);
  if (index >= 0) {
    const tasks = [...old.tasks];
    const previous = tasks[index] ?? task;
    tasks[index] = mergeIncomingSprintTask(previous, task);
    return { ...old, tasks };
  }
  return { ...old, tasks: [...old.tasks, task] };
}

/** Добавление задачи во все кэши спринта — без refetch Tracker (индекс отстаёт). */
export function upsertSprintTaskInQueries(
  queryClient: QueryClient,
  sprintId: number | null,
  task: Task
): void {
  const issueKey = task.id.trim();
  if (!sprintId || !issueKey) {
    return;
  }
  queryClient.setQueriesData<TasksResponse>(
    {
      predicate: (query) => queryKeyTouchesSprintTasks(query.queryKey, sprintId),
    },
    (old) => upsertTaskInTasksResponse(old, task)
  );
  // Задача пришла в спринт — возможно, из бэклога.
  invalidateBacklogQueries(queryClient);
}

export function removeSprintTaskFromQueries(
  queryClient: QueryClient,
  sprintId: number | null,
  issueKey: string
): void {
  const key = issueKey.trim();
  if (!sprintId || !key) {
    return;
  }
  queryClient.setQueriesData<TasksResponse>(
    { predicate: (query) => queryKeyTouchesSprintTasks(query.queryKey, sprintId) },
    (old) => removeTaskFromTasksResponse(old, key)
  );
  // Задача ушла из спринта — возможно, в бэклог.
  invalidateBacklogQueries(queryClient);
}

function removeTaskFromTasksResponse(
  old: TasksResponse | undefined,
  issueKey: string
): TasksResponse | undefined {
  if (!old?.tasks) {
    return old;
  }
  const tasks = old.tasks.filter((task) => task.id !== issueKey && task.originalTaskId !== issueKey);
  if (tasks.length === old.tasks.length) {
    return old;
  }
  return { ...old, tasks };
}

export function reloadSprintTasksQueries(
  queryClient: QueryClient,
  sprintId: number | null
): Promise<void> {
  if (!sprintId) {
    return Promise.resolve();
  }
  return queryClient.invalidateQueries({
    predicate: (query) => queryKeyTouchesSprintTasks(query.queryKey, sprintId),
  });
}

/**
 * Сброс кэша палитры и задач после сохранения настроек статусов в админке.
 * `removeQueries`, не invalidate: глобально refetchOnMount=false, иначе останется старый снимок.
 */
export function resetPlannerPaletteQueryCaches(
  queryClient: QueryClient,
  organizationId: string
): void {
  const orgId = organizationId.trim();
  if (orgId) {
    queryClient.removeQueries({ queryKey: ['planner-integration-rules', orgId] });
  }
  queryClient.removeQueries({ queryKey: ['tasks'] });
}

/**
 * Загрузка списка задач спринта для кэша `useTasks`.
 *
 * Снимок задач в PG на сервере — только для первой загрузки: он отстаёт от трекера и отбирает
 * задачи по команде доски, а трекер отдаёт весь спринт. Перезагрузка списка, который уже на экране
 * (realtime без payload, смена правил), снимок не берёт — иначе часть задач пропадала с доски до
 * следующего фонового обновления.
 */
export async function loadSprintTasksForQuery(
  sprintId: number,
  boardId: number | null | undefined,
  previous: TasksResponse | undefined,
  fetchTasks: typeof fetchSprintTasks = fetchSprintTasks
): Promise<TasksResponse> {
  const data = await fetchTasks(
    sprintId,
    boardId || undefined,
    undefined,
    previous ? { skipSnapshots: true } : undefined
  );
  // Перезагрузка списка (realtime, смена правил) не стирает черновики и свежие статусы на экране.
  return reconcileFetchedSprintTasks(data, previous);
}

/**
 * Хук для загрузки задач спринта
 */
export function useTasks(sprintId: number | null, boardId?: number | null) {
  const forDemoPlanner = useDemoPlannerBoardsQueryScope();
  const queryClient = useQueryClient();
  const queryKey = sprintTasksQueryKey(sprintId, boardId, forDemoPlanner);
  return useQuery({
    queryKey,
    queryFn: (): Promise<TasksResponse> => {
      if (!sprintId) {
        return Promise.reject(new Error('Sprint ID is required'));
      }
      return loadSprintTasksForQuery(sprintId, boardId, queryClient.getQueryData<TasksResponse>(queryKey));
    },
    enabled: !!sprintId,
    staleTime: 1000 * 60 * 2, // 2 минуты (задачи меняются чаще)
  });
}
