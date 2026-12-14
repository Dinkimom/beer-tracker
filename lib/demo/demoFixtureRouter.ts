import type { DemoFixtureResult } from './demoFixtureRouterTypes';
import type { SprintGoalPlanRow } from '@/lib/sprintGoals/sprintGoalPlanRow';
import type { PlanPatchGoalPreview } from '@/lib/sprints/sprintPlanPatchGoalPreview';
import type { InternalAxiosRequestConfig } from 'axios';

import { randomUuid } from '@/lib/randomUuid';
import { defaultRetroColumnTemplate } from '@/lib/retro/retroBoard';
import { DEFAULT_METRICS_QUARTERS } from '@/lib/sprintMetrics/aggregateSprintMetrics';
import { buildSprintBeerScoreResponse } from '@/lib/sprintMetrics/sprintAchievements';

import { buildDemoBurndownPayload } from './demoFixtureBurndown';
import { demoSprintHistory } from './demoFixtureHistory';
import { handleDemoAgentDraft } from './demoFixtureRouterAgentDraft';
import { handleDemoComments } from './demoFixtureRouterComments';
import { handleDemoIssueSprint } from './demoFixtureRouterIssueSprint';
import { handleDemoMisc } from './demoFixtureRouterMisc';
import { handleDemoPositions } from './demoFixtureRouterPositions';
import { handleDemoQuarterlyPlans } from './demoFixtureRouterQuarterlyPlans';
import { demoPlannerIntegrationRules } from './demoFixtureSeed';
import { buildDemoBoardSprintMetrics } from './demoFixtureSprintMetrics';
import {
  getDemoFixtureStore,
  getDemoSprintTasks,
  replaceDemoFeatureLanes,
  replaceDemoRetroBoard,
} from './demoFixtureStore';
import { handleDemoWorkflow } from './demoFixtureWorkflow';
import { DEMO_BOARD_ID, DEMO_ORG_ID, DEMO_SPRINT_ID } from './demoIds';
import { DEMO_PLATFORM_MEMBERS } from './demoQuarterlyPlanSeed';

function parseBody(config: InternalAxiosRequestConfig): unknown {
  const raw = config.data;
  if (raw == null || raw === '') return undefined;
  if (typeof raw === 'object') return raw;
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as unknown;
    } catch {
      return raw;
    }
  }
  return raw;
}

function queryParams(config: InternalAxiosRequestConfig): URLSearchParams {
  const params = new URLSearchParams();
  const url = config.url ?? '';
  const q = url.includes('?') ? url.slice(url.indexOf('?') + 1) : '';
  if (q) {
    new URLSearchParams(q).forEach((v, k) => params.set(k, v));
  }
  const raw = config.params;
  if (raw && typeof raw === 'object') {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
      if (v == null) continue;
      params.set(k, String(v));
    }
  }
  return params;
}

function joinBaseAndUrl(base: string, url: string): string {
  if (url.startsWith('http')) {
    return new URL(url).pathname;
  }
  const prefix = url.startsWith('/') ? '' : '/';
  return `${base}${prefix}${url}`;
}

function resolvePath(config: InternalAxiosRequestConfig): string {
  const base = (config.baseURL ?? '').replace(/\/$/, '');
  let url = config.url ?? '';
  if (url.includes('?')) url = url.slice(0, url.indexOf('?'));
  let full = joinBaseAndUrl(base, url);
  if (full.startsWith('/api/demo')) {
    full = full.slice('/api/demo'.length) || '/';
  }
  if (!full.startsWith('/')) full = `/${full}`;
  return full.replace(/\/+/g, '/');
}

function ok(data: unknown, status = 200): DemoFixtureResult {
  return { data, status };
}

function notFound(message = 'Not found'): DemoFixtureResult {
  return { data: { error: message }, status: 404 };
}

function matchSprintId(path: string, suffix: string): number | null {
  const re = new RegExp(`^/sprints/(\\d+)/${suffix}$`);
  const m = path.match(re);
  return m ? Number(m[1]) : null;
}

function handleAuthSession(): DemoFixtureResult {
  const store = getDemoFixtureStore();
  return ok({
    user: {
      id: 'demo-user',
      email: 'demo@beer-tracker.local',
      emailVerified: true,
    },
    organizations: [
      {
        id: store.orgId,
        name: 'Demo Organization',
        slug: 'demo',
        role: 'org_admin',
        canAccessAdmin: false,
        canUsePlanner: true,
        managedTeamIds: null,
        issueTracker: null,
      },
    ],
  });
}

function handleBoards(path: string, method: string, params: URLSearchParams): DemoFixtureResult | null {
  const store = getDemoFixtureStore();
  if (path === '/boards' && method === 'get') {
    return ok([store.board]);
  }
  if (path === `/boards/${DEMO_BOARD_ID}/sprint-metrics` && method === 'get') {
    return ok(buildDemoBoardSprintMetrics(Number(params.get('quarters') ?? 4)));
  }
  const boardMatch = path.match(/^\/boards\/(\d+)$/);
  if (boardMatch && method === 'get') {
    const id = Number(boardMatch[1]);
    if (id !== DEMO_BOARD_ID) return notFound();
    return ok(store.boardParams);
  }
  return null;
}

function handleSprintsList(path: string, method: string, params: URLSearchParams): DemoFixtureResult | null {
  const store = getDemoFixtureStore();
  if (path === '/sprints' && method === 'get') {
    const boardId = Number(params.get('boardId') ?? DEMO_BOARD_ID);
    if (boardId !== DEMO_BOARD_ID) return ok([]);
    return ok(store.sprints);
  }
  if (path === '/sprints/assignee-velocity' && method === 'get') {
    return ok(store.assigneeVelocity);
  }
  return null;
}

function handleTracker(path: string, method: string, params: URLSearchParams): DemoFixtureResult | null {
  if (path !== '/tracker' || method !== 'get') return null;
  const store = getDemoFixtureStore();
  const sprintId = Number(params.get('sprintId') ?? DEMO_SPRINT_ID);
  const sprint = store.sprints.find((s) => s.id === sprintId);
  return ok({
    developers: store.developers,
    sprintInfo: sprint
      ? {
          id: sprint.id,
          name: sprint.name,
          startDate: sprint.startDate,
          endDate: sprint.endDate,
          startDateTime: sprint.startDateTime,
          endDateTime: sprint.endDateTime,
          status: sprint.status,
          version: sprint.version,
        }
      : store.sprintInfo,
    tasks: getDemoSprintTasks(sprintId),
  });
}

function handleBacklog(path: string, method: string, params: URLSearchParams): DemoFixtureResult | null {
  if (path !== '/backlog' || method !== 'get') return null;
  const store = getDemoFixtureStore();
  const page = Number(params.get('page') ?? 1);
  const perPage = Number(params.get('perPage') ?? 50);
  const tasks = store.backlogTasks;
  return ok({
    developers: store.developers,
    pagination: {
      page,
      perPage,
      totalCount: tasks.length,
      totalPages: 1,
    },
    tasks,
  });
}

/** Привязка цели к строке плана живёт только на сервере: без записи в стор её сотрёт перечитывание целей. */
type DemoGoals = ReturnType<typeof getDemoFixtureStore>['goals'];

/** Цели спринта демо: у текущего — из сида, у остальных — свои, пустые до первой цели. */
function demoGoalsOf(sprintId: number): DemoGoals {
  const store = getDemoFixtureStore();
  if (sprintId === DEMO_SPRINT_ID) return store.goals;
  store.goalsBySprint[sprintId] ??= { delivery: [], discovery: [] };
  return store.goalsBySprint[sprintId];
}

function findDemoGoal(goalId: string) {
  const store = getDemoFixtureStore();
  const all = [store.goals, ...Object.values(store.goalsBySprint)].flatMap((goals) => [...goals.delivery, ...goals.discovery]);
  return all.find((item) => item.id === goalId);
}

/** Новая цель демо: в список своего спринта и типа. */
function addDemoGoal(body: unknown) {
  const input = (body ?? {}) as { goalType?: string; sprintId?: number; text?: string };
  const item = { checked: false, checklistItemType: 'standard' as const, id: randomUuid(), planRow: null, text: input.text ?? '' };
  demoGoalsOf(Number(input.sprintId))[input.goalType === 'discovery' ? 'discovery' : 'delivery'].push(item);
  return item;
}

function deleteDemoGoal(goalId: string): void {
  const store = getDemoFixtureStore();
  for (const goals of [store.goals, ...Object.values(store.goalsBySprint)]) {
    goals.delivery = goals.delivery.filter((item) => item.id !== goalId);
    goals.discovery = goals.discovery.filter((item) => item.id !== goalId);
  }
}

/** Правка цели в демо: текст, отметка и строка плана (QG5). */
function storeDemoGoalPatch(goalId: string, body: unknown): void {
  const goal = findDemoGoal(goalId);
  const patch = (body ?? {}) as { checked?: boolean; planRow?: SprintGoalPlanRow | null; text?: string };
  if (!goal) return;
  if (patch.planRow !== undefined) goal.planRow = patch.planRow;
  if (patch.text !== undefined) goal.text = patch.text;
  if (patch.checked !== undefined) goal.checked = patch.checked;
}

/** Правки целей из предложения агента (`?agent=`); без него поля в ответе нет. */
function demoGoalPreviews(goalType: 'delivery' | 'discovery'): { goalPreviews?: PlanPatchGoalPreview[] } {
  const draft = getDemoFixtureStore().agentDraft;
  const goalPreviews = draft ? draft.goalPreviews.filter((preview) => preview.goalType === goalType) : [];
  return goalPreviews.length > 0 ? { goalPreviews } : {};
}

function handleSprintGoals(
  path: string,
  method: string,
  params: URLSearchParams,
  body: unknown
): DemoFixtureResult | null {
  if (path === '/sprint-goals' && method === 'get') {
    const goalType = params.get('goalType') === 'discovery' ? 'discovery' : 'delivery';
    const items = demoGoalsOf(Number(params.get('sprintId')))[goalType];
    const checklistDone = items.filter((i) => i.checked).length;
    return ok({
      checklistDone,
      checklistItems: items,
      checklistTotal: items.length,
      ...demoGoalPreviews(goalType),
    });
  }
  if (path === '/sprint-goals' && method === 'post') {
    return ok({ success: true, item: addDemoGoal(body) });
  }
  if (path.startsWith('/sprint-goals/') && method === 'patch') {
    storeDemoGoalPatch(decodeURIComponent(path.slice('/sprint-goals/'.length)), body);
    return ok({ success: true });
  }
  if (path.startsWith('/sprint-goals/') && method === 'delete') {
    deleteDemoGoal(decodeURIComponent(path.slice('/sprint-goals/'.length)));
    return ok({ success: true });
  }
  return null;
}

function handleLinks(path: string, method: string): DemoFixtureResult | null {
  const store = getDemoFixtureStore();
  if (path.match(/^\/sprints\/\d+\/links$/) && method === 'get') {
    return ok({ links: store.links });
  }
  if (path.match(/^\/sprints\/\d+\/links$/) && (method === 'post' || method === 'delete' || method === 'patch')) {
    return ok({ success: true });
  }
  if (path.match(/^\/sprints\/\d+\/links\/batch$/) && method === 'post') {
    return ok({ success: true });
  }
  if (path.match(/^\/sprints\/\d+\/links\/clear$/) && method === 'delete') {
    return ok({ success: true });
  }
  return null;
}

function handleRetro(path: string, method: string, body: unknown): DemoFixtureResult | null {
  const sprintId = matchSprintId(path, 'retro');
  if (sprintId == null) return null;
  const store = getDemoFixtureStore();
  if (method === 'get') {
    return ok({ board: store.retroBoards[String(sprintId)] ?? null });
  }
  if (method === 'put') {
    const payload = body as { board?: (typeof store.retroBoards)[string] } | undefined;
    if (payload?.board) {
      replaceDemoRetroBoard(sprintId, payload.board);
      return ok({ board: payload.board });
    }
    return ok({ board: store.retroBoards[String(sprintId)] ?? null });
  }
  return null;
}

function handleFeatureLanes(path: string, method: string, body: unknown): DemoFixtureResult | null {
  const sprintId = matchSprintId(path, 'feature-lanes');
  if (sprintId == null) return null;
  const store = getDemoFixtureStore();
  if (method === 'get') {
    return ok({ lanes: store.featureLanes });
  }
  if (method === 'put') {
    const lanes = body as typeof store.featureLanes;
    if (lanes) replaceDemoFeatureLanes(lanes);
    return ok({ success: true });
  }
  return null;
}

/**
 * Скор демо считается той же формулой, что на сервере: факты — из демо-истории метрик, цели — из целей
 * спринта демо (delivery и discovery), поэтому счётчик сходится с вкладкой «Спринт» и меняется от отметок.
 * У прошлых спринтов цели — из той же истории метрик.
 */
function demoScoreWithGoals(store: ReturnType<typeof getDemoFixtureStore>, sprintId: number) {
  const goals = [...store.goals.delivery, ...store.goals.discovery];
  const metrics = buildDemoBoardSprintMetrics(DEFAULT_METRICS_QUARTERS);
  // Текущий спринт закрыли в демо («Завершить спринт») — его скор становится итогом, как на сервере.
  const finished = store.sprints.some((sprint) => sprint.id === DEMO_SPRINT_ID && sprint.archived);
  const records = metrics.records.map((record) =>
    record.sprintId === DEMO_SPRINT_ID
      ? {
          ...record,
          goals: { done: goals.filter((goal) => goal.checked).length, total: goals.length },
          open: record.open && !finished,
        }
      : record
  );
  return buildSprintBeerScoreResponse({ ...metrics, records }, sprintId, true);
}

/** «Завершить спринт» и «Начать спринт»: статус меняется в спринте фикстуры. */
function demoUpdateSprintStatus(
  store: ReturnType<typeof getDemoFixtureStore>,
  sprintId: number,
  body: unknown
): DemoFixtureResult {
  const sprint = store.sprints.find((item) => item.id === sprintId);
  const status = (body as { status?: string } | null)?.status;
  if (!sprint || !status) return notFound();
  sprint.status = status;
  sprint.archived = status === 'archived';
  if (store.sprintInfo.id === sprintId) store.sprintInfo.status = status;
  return ok({
    sprint: {
      endDate: sprint.endDate,
      endDateTime: sprint.endDateTime,
      id: sprint.id,
      name: sprint.name,
      startDate: sprint.startDate,
      startDateTime: sprint.startDateTime,
      status,
      version: sprint.version,
    },
    success: true,
  });
}

function handleSprintExtras(path: string, method: string, body: unknown): DemoFixtureResult | null {
  const store = getDemoFixtureStore();
  const statusSprintId = matchSprintId(path, 'status');
  if (statusSprintId != null && method === 'patch') {
    return demoUpdateSprintStatus(store, statusSprintId, body);
  }
  if (matchSprintId(path, 'burndown') != null && method === 'get') {
    return ok(buildDemoBurndownPayload(store));
  }
  const scoreSprintId = matchSprintId(path, 'score');
  if (scoreSprintId != null && method === 'get') {
    return ok(demoScoreWithGoals(store, scoreSprintId));
  }
  const historySprintId = matchSprintId(path, 'history');
  if (historySprintId != null && method === 'get') {
    return ok({ events: demoSprintHistory(historySprintId) });
  }
  return null;
}

/** В демо агента нет — сессий с ним тоже. */
function handleAgentSessions(path: string, method: string): DemoFixtureResult | null {
  if (matchSprintId(path, 'agent-sessions') != null) {
    return ok(method === 'get' ? { draftSessionId: null, sessions: [] } : { ok: true });
  }
  return path.startsWith('/agent-sessions/') ? ok({ ok: true }) : null;
}

/**
 * «Добавить участника» на доске спринта: поиск по людям организации, которых ещё нет в команде
 * (команда Platform с квартальной доски), и добавление найденного в команду доски.
 */
function handleTeamMemberRegistry(
  path: string,
  method: string,
  params: URLSearchParams,
  body: unknown
): DemoFixtureResult | null {
  const store = getDemoFixtureStore();
  const outsideTeam = DEMO_PLATFORM_MEMBERS.filter(
    (person) => !store.developers.some((developer) => developer.id === person.id)
  );
  if (path === '/teams/members/registry-search' && method === 'get') {
    const query = (params.get('q') ?? '').trim().toLowerCase();
    const items = outsideTeam
      .filter((person) => person.name.toLowerCase().includes(query))
      .map((person) => ({ avatarUrl: null, displayName: person.name, email: null, staffUid: person.id, trackerId: person.id }));
    return ok({ items });
  }
  if (path === '/teams/members' && method === 'post') {
    const staffUid = (body as { staffUid?: unknown } | undefined)?.staffUid;
    const person = outsideTeam.find((candidate) => candidate.id === staffUid);
    if (!person) return notFound('No such person outside the team');
    store.developers = [...store.developers, person];
    return ok({ success: true });
  }
  return null;
}

/** Люди организации для выбора человека (поля перехода и др.): команда доски и команда Platform. */
function handleUsers(path: string, method: string, params: URLSearchParams): DemoFixtureResult | null {
  if (method !== 'get' || !path.startsWith('/users/')) return null;
  const people = [...getDemoFixtureStore().developers, ...DEMO_PLATFORM_MEMBERS].map((person) => ({
    avatarUrl: person.avatarUrl ?? null,
    displayName: person.name,
    email: null,
    trackerId: person.id,
  }));
  if (path === '/users/search') {
    const query = (params.get('q') ?? '').trim().toLowerCase();
    return ok({ items: people.filter((person) => person.displayName.toLowerCase().includes(query)) });
  }
  const person = people.find((candidate) => candidate.trackerId === decodeURIComponent(path.slice('/users/'.length)));
  return person ? ok(person) : null;
}

function handleTeamsAndRules(path: string, method: string): DemoFixtureResult | null {
  const store = getDemoFixtureStore();
  if (path === '/teams/members' && method === 'get') {
    return ok({ developers: store.developers });
  }
  if (path === '/planner-integration-rules' && method === 'get') {
    return ok(demoPlannerIntegrationRules());
  }
  if (path.match(/^\/organizations\/[^/]+\/planner-integration-rules$/) && method === 'get') {
    return ok(demoPlannerIntegrationRules());
  }
  if (path.match(/^\/organizations\/[^/]+\/retro-template$/) && method === 'get') {
    return ok({ columns: defaultRetroColumnTemplate(), updatedAt: null });
  }
  return null;
}

/**
 * In-memory handler for all `/api/demo/**` calls from the fixture axios adapter.
 */
export function handleDemoFixtureRequest(config: InternalAxiosRequestConfig): DemoFixtureResult {
  const method = (config.method ?? 'get').toLowerCase();
  const path = resolvePath(config);
  const params = queryParams(config);
  const body = parseBody(config);

  if (path === '/auth/session' && method === 'get') {
    return handleAuthSession();
  }

  const handlers: Array<() => DemoFixtureResult | null> = [
    () => handleBoards(path, method, params),
    () => handleSprintsList(path, method, params),
    () => handleTracker(path, method, params),
    () => handleBacklog(path, method, params),
    () => handleSprintGoals(path, method, params, body),
    () => handleDemoPositions(path, method, params, body),
    () => handleLinks(path, method),
    // До заметок и сессий: решения по черновику агента идут по тем же путям (`…/comments/pending`).
    () => handleDemoAgentDraft(path, method, params, body),
    () => handleDemoComments(path, method, params, body),
    () => handleRetro(path, method, body),
    () => handleFeatureLanes(path, method, body),
    () => handleSprintExtras(path, method, body),
    () => handleTeamMemberRegistry(path, method, params, body),
    () => handleUsers(path, method, params),
    () => handleTeamsAndRules(path, method),
    () => handleAgentSessions(path, method),
    () => handleDemoWorkflow(path, method, body),
    () => handleDemoIssueSprint(path, method, body),
    () => handleDemoQuarterlyPlans(path, method, params, body),
    () => handleDemoMisc(path, method, params, body),
  ];

  for (const run of handlers) {
    const result = run();
    if (result) return result;
  }

  if (method !== 'get') {
    return ok({ success: true, demo: true, path });
  }
  return ok({ demo: true, orgId: DEMO_ORG_ID, path });
}
