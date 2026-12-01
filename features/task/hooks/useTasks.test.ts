import type { Task } from '@/types';

import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';

import {
  loadSprintTasksForQuery,
  patchSprintInfoInTasksQueries,
  patchSprintTaskStatusInQueries,
  patchSprintTasksQuery,
  queryKeyTouchesSprintTasks,
  removeSprintTaskFromQueries,
  resetPlannerPaletteQueryCaches,
  sprintTasksQueryKey,
  upsertSprintTaskInQueries,
} from './useTasks';

describe('sprintTasksQueryKey', () => {
  it('нормализует boardId: undefined → null в ключе', () => {
    expect(sprintTasksQueryKey(10, undefined)).toEqual(['tasks', 10, null]);
  });

  it('сохраняет числовой boardId', () => {
    expect(sprintTasksQueryKey(10, 5)).toEqual(['tasks', 10, 5]);
  });

  it('добавляет сегмент demo для демо-планера', () => {
    expect(sprintTasksQueryKey(10, 5, true)).toEqual(['tasks', 'demo', 10, 5]);
  });

  it('не путает sprintId с boardId при инвалидации задач', () => {
    expect(queryKeyTouchesSprintTasks(sprintTasksQueryKey(12, 12), 12)).toBe(true);
    expect(queryKeyTouchesSprintTasks(sprintTasksQueryKey(5, 12), 12)).toBe(false);
    expect(queryKeyTouchesSprintTasks(sprintTasksQueryKey(12, 12, true), 12)).toBe(true);
    expect(queryKeyTouchesSprintTasks(['sprints', 12], 12)).toBe(false);
  });
});

describe('patchSprintTasksQuery', () => {
  it('обновляет только tasks в кэше', () => {
    const qc = new QueryClient();
    const bundle = {
      developers: [{ id: 'd1', name: 'A' }],
      sprintInfo: { id: 1, name: 'S', status: 'in_progress' as const, version: 1 },
      tasks: [{ id: 't1', name: 'X' } as Task],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), bundle);

    patchSprintTasksQuery(qc, 5, 1, (prev) => [...prev, { id: 't2', name: 'Y' } as Task]);

    const next = qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1));
    expect(next?.tasks).toHaveLength(2);
    expect(next?.developers).toEqual(bundle.developers);
    expect(next?.sprintInfo).toEqual(bundle.sprintInfo);
  });

  it('при пустом кэше ничего не пишет', () => {
    const qc = new QueryClient();
    patchSprintTasksQuery(qc, 5, 1, () => []);
    expect(qc.getQueryData(sprintTasksQueryKey(5, 1))).toBeUndefined();
  });

  it('пишет в демо-ключ при forDemoPlanner', () => {
    const qc = new QueryClient();
    const bundle = {
      developers: [],
      sprintInfo: null,
      tasks: [{ id: 't1', name: 'X' } as Task],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1, true), bundle);
    patchSprintTasksQuery(qc, 5, 1, (prev) => [...prev, { id: 't2', name: 'Y' } as Task], true);
    const after = qc.getQueryData<{ tasks: Task[] }>(sprintTasksQueryKey(5, 1, true));
    expect(after?.tasks).toHaveLength(2);
  });
});

describe('patchSprintInfoInTasksQueries', () => {
  it('обновляет sprintInfo во всех query текущего спринта', () => {
    const qc = new QueryClient();
    const currentBundle = {
      developers: [],
      sprintInfo: { id: 5, name: 'Sprint 5', status: 'draft', version: 1 },
      tasks: [{ id: 't1', name: 'X' } as Task],
    };
    const otherBundle = {
      developers: [],
      sprintInfo: { id: 6, name: 'Sprint 6', status: 'draft', version: 1 },
      tasks: [{ id: 't2', name: 'Y' } as Task],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), currentBundle);
    qc.setQueryData(sprintTasksQueryKey(5, 1, true), currentBundle);
    qc.setQueryData(sprintTasksQueryKey(6, 1), otherBundle);

    patchSprintInfoInTasksQueries(qc, {
      id: 5,
      name: 'Sprint 5',
      status: 'in_progress',
      startDate: '2026-05-01',
      startDateTime: '2026-05-01T00:00:00.000+0000',
      endDate: '2026-05-14',
      endDateTime: '2026-05-14T00:00:00.000+0000',
      version: 2,
    });

    expect(qc.getQueryData<typeof currentBundle>(sprintTasksQueryKey(5, 1))?.sprintInfo).toMatchObject({
      status: 'in_progress',
      version: 2,
    });
    expect(qc.getQueryData<typeof currentBundle>(sprintTasksQueryKey(5, 1, true))?.sprintInfo).toMatchObject({
      status: 'in_progress',
      version: 2,
    });
    expect(qc.getQueryData<typeof otherBundle>(sprintTasksQueryKey(6, 1))?.sprintInfo).toEqual(
      otherBundle.sprintInfo
    );
  });

  it('fills sprintInfo when the tasks payload had none', () => {
    const qc = new QueryClient();
    qc.setQueryData(sprintTasksQueryKey(5, 1), {
      developers: [],
      sprintInfo: null,
      tasks: [],
    });

    patchSprintInfoInTasksQueries(qc, {
      id: 5,
      name: 'Sprint 5',
      status: 'in_progress',
      startDate: '2026-05-01',
      startDateTime: '2026-05-01T00:00:00.000+0000',
      endDate: '2026-05-14',
      endDateTime: '2026-05-14T00:00:00.000+0000',
      version: 2,
    });

    expect(qc.getQueryData<{ sprintInfo: { status: string } }>(sprintTasksQueryKey(5, 1))?.sprintInfo).toMatchObject({
      status: 'in_progress',
      version: 2,
    });
  });
});

describe('patchSprintTaskStatusInQueries', () => {
  it('updates originalStatus and mapped status for the matching issue', () => {
    const qc = new QueryClient();
    const bundle = {
      developers: [],
      sprintInfo: { id: 5, name: 'S', status: 'in_progress' as const, version: 1 },
      tasks: [
        { id: 'BT-1', name: 'A', originalStatus: 'open', status: 'todo' as const },
        { id: 'BT-2', name: 'B', originalStatus: 'open', status: 'todo' as const },
      ] as Task[],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), bundle);

    patchSprintTaskStatusInQueries(qc, 5, { issueKey: 'BT-1', statusKey: 'inProgress' });

    const next = qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1));
    expect(next?.tasks[0]).toMatchObject({
      id: 'BT-1',
      originalStatus: 'inProgress',
      status: 'in-progress',
      statusColorKey: 'inprogress',
    });
    expect(next?.tasks[1]).toMatchObject({ id: 'BT-2', originalStatus: 'open', status: 'todo' });
  });

  it('recomputes statusColorKey so remote status sync updates badge color', () => {
    const qc = new QueryClient();
    const bundle = {
      developers: [],
      sprintInfo: { id: 5, name: 'S', status: 'in_progress' as const, version: 1 },
      tasks: [
        {
          id: 'BT-1',
          name: 'A',
          originalStatus: 'inProgress',
          status: 'in-progress' as const,
          statusColorKey: 'inprogress',
        },
      ] as Task[],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), bundle);
    qc.setQueryData(['planner-integration-rules', 'org-1'], {
      configRevision: 1,
      flags: { zeroDevPositiveQaRule: false },
      releaseReadiness: { readyStatusKey: null },
      statusDefaultsByTrackerStatusType: {},
      statusOverridesByStatusKey: {
        closed: { visualToken: 'closed' },
      },
      testingFlowMode: 'embedded_in_dev',
      validationThresholds: {},
    });

    patchSprintTaskStatusInQueries(qc, 5, { issueKey: 'BT-1', statusKey: 'closed' });

    expect(qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1))?.tasks[0]).toMatchObject({
      originalStatus: 'closed',
      status: 'done',
      statusColorKey: 'closed',
    });
  });

  it('stores the tracker status label and drops a stale one when the next event has none', () => {
    const qc = new QueryClient();
    const bundle = {
      developers: [],
      sprintInfo: { id: 5, name: 'S', status: 'in_progress' as const, version: 1 },
      tasks: [
        {
          id: 'BT-1',
          name: 'A',
          originalStatus: 'open',
          originalStatusDisplay: 'Открыта',
          status: 'todo' as const,
        },
      ] as Task[],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), bundle);

    patchSprintTaskStatusInQueries(qc, 5, {
      issueKey: 'BT-1',
      statusDisplay: 'В работе',
      statusKey: 'вработе',
    });

    expect(qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1))?.tasks[0]).toMatchObject({
      originalStatus: 'вработе',
      originalStatusDisplay: 'В работе',
    });

    patchSprintTaskStatusInQueries(qc, 5, { issueKey: 'BT-1', statusKey: 'closed' });

    expect(qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1))?.tasks[0]?.originalStatusDisplay).toBeUndefined();
  });
});

describe('upsertSprintTaskInQueries', () => {
  it('appends a new issue and replaces an existing one', () => {
    const qc = new QueryClient();
    const bundle = {
      developers: [],
      sprintInfo: { id: 5, name: 'S', status: 'in_progress' as const, version: 1 },
      tasks: [{ id: 'BT-1', name: 'Old' }] as Task[],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), bundle);

    upsertSprintTaskInQueries(qc, 5, { id: 'BT-1', name: 'Updated' } as Task);
    upsertSprintTaskInQueries(qc, 5, { id: 'BT-2', name: 'New' } as Task);

    expect(qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1))?.tasks.map((task) => task.id)).toEqual([
      'BT-1',
      'BT-2',
    ]);
    expect(qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1))?.tasks[0]?.name).toBe('Updated');
  });

  it('keeps a locally saved description when upsert snapshot has none', () => {
    const qc = new QueryClient();
    const bundle = {
      developers: [],
      sprintInfo: { id: 5, name: 'S', status: 'in_progress' as const, version: 1 },
      tasks: [{ id: 'BT-1', name: 'Old', description: 'Saved locally' }] as Task[],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), bundle);

    upsertSprintTaskInQueries(qc, 5, { id: 'BT-1', name: 'From snapshot' } as Task);

    expect(qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1))?.tasks[0]).toMatchObject({
      description: 'Saved locally',
      name: 'From snapshot',
    });
  });

  it('keeps a planner feature-draft parent when Tracker snapshot has none', () => {
    const qc = new QueryClient();
    const draftParent = {
      display: 'Пупи',
      id: 'feature-draft:1',
      key: 'feature-draft:1',
    };
    const bundle = {
      developers: [],
      sprintInfo: { id: 5, name: 'S', status: 'in_progress' as const, version: 1 },
      tasks: [{ id: 'BT-1', name: 'Local', parent: draftParent }] as Task[],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), bundle);

    upsertSprintTaskInQueries(qc, 5, { id: 'BT-1', name: 'From snapshot' } as Task);

    expect(qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1))?.tasks[0]).toMatchObject({
      name: 'From snapshot',
      parent: draftParent,
    });
  });
});

describe('removeSprintTaskFromQueries', () => {
  it('drops the matching issue from the sprint tasks cache', () => {
    const qc = new QueryClient();
    const bundle = {
      developers: [],
      sprintInfo: { id: 5, name: 'S', status: 'in_progress' as const, version: 1 },
      tasks: [
        { id: 'BT-1', name: 'A' },
        { id: 'BT-2', name: 'B' },
      ] as Task[],
    };
    qc.setQueryData(sprintTasksQueryKey(5, 1), bundle);

    removeSprintTaskFromQueries(qc, 5, 'BT-1');

    expect(qc.getQueryData<typeof bundle>(sprintTasksQueryKey(5, 1))?.tasks.map((task) => task.id)).toEqual([
      'BT-2',
    ]);
  });
});

describe('loadSprintTasksForQuery', () => {
  const response = (ids: string[]) => ({
    developers: [],
    sprintInfo: null,
    tasks: ids.map((id) => ({ id, name: id })) as Task[],
  });

  it('first load may use the server PG snapshot', async () => {
    const fetchTasks = vi.fn().mockResolvedValue(response(['BT-1']));

    await loadSprintTasksForQuery(5, 1, undefined, fetchTasks);

    expect(fetchTasks).toHaveBeenCalledWith(5, 1, undefined, undefined);
  });

  it('reload of a list already on screen skips the PG snapshot', async () => {
    const fetchTasks = vi.fn().mockResolvedValue(response(['BT-1', 'BT-2']));

    const result = await loadSprintTasksForQuery(5, null, response(['BT-1', 'BT-2']), fetchTasks);

    expect(fetchTasks).toHaveBeenCalledWith(5, undefined, undefined, { skipSnapshots: true });
    expect(result.tasks.map((task) => task.id)).toEqual(['BT-1', 'BT-2']);
  });
});

describe('resetPlannerPaletteQueryCaches', () => {
  it('removes planner rules and all sprint task caches', () => {
    const qc = new QueryClient();
    const orgId = 'org-1';
    qc.setQueryData(['planner-integration-rules', orgId], { configRevision: 1 });
    qc.setQueryData(['planner-integration-rules', 'org-other'], { configRevision: 9 });
    qc.setQueryData(sprintTasksQueryKey(5, 1), { tasks: [] });
    qc.setQueryData(['sprints', 5], { items: [] });

    resetPlannerPaletteQueryCaches(qc, orgId);

    expect(qc.getQueryData(['planner-integration-rules', orgId])).toBeUndefined();
    expect(qc.getQueryData(['planner-integration-rules', 'org-other'])).toEqual({ configRevision: 9 });
    expect(qc.getQueryData(sprintTasksQueryKey(5, 1))).toBeUndefined();
    expect(qc.getQueryData(['sprints', 5])).toEqual({ items: [] });
  });
});
