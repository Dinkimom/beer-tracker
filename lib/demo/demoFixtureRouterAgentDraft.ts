import type { DemoAgentDraft } from './demoFixtureAgentDraft';
import type { DemoFixtureResult } from './demoFixtureRouterTypes';
import type { DemoFixtureState } from './demoFixtureSeed';
import type { AgentSession, AgentSessionMessage } from '@/lib/agentSessions/agentSession';
import type { PlanPatchGoalPreview } from '@/lib/sprints/sprintPlanPatchGoalPreview';
import type { PlanPatchPositionPreview } from '@/lib/sprints/sprintPlanPatchPositionPreview';

import {
  getDemoFixtureStore,
  moveDemoIssueToSprint,
  removeDemoComment,
  removeDemoPosition,
  upsertDemoComment,
  upsertDemoPosition,
} from './demoFixtureStore';

/**
 * Черновик агента в демо (`lib/demo/demoFixtureAgentDraft.ts`): решения по карточкам, целям и заметкам
 * предложения и сессия чата. Всё в памяти вкладки; агент не отвечает — сессия после реплики ждёт его.
 * Realtime в демо нет: карточка, принятая из бэклога, появится на доске после перечитывания задач.
 */

type DemoCommentRow = DemoFixtureState['comments'][number];
type DemoGoal = DemoFixtureState['goals']['delivery'][number];

function ok(data: unknown): DemoFixtureResult {
  return { data, status: 200 };
}

function sprintIdOf(path: string, suffix: string): number | null {
  const match = new RegExp(`^/sprints/(\\d+)/${suffix}$`).exec(path);
  return match ? Number(match[1]) : null;
}

function stringField(source: unknown, key: string): string | undefined {
  const value = (source as Record<string, unknown> | undefined)?.[key];
  return typeof value === 'string' && value ? value : undefined;
}

/** Выбранные пункты уходят из списка предложения; без id — все. */
function takeFrom<T>(items: T[], id: string | undefined, idOf: (item: T) => string): { rest: T[]; taken: T[] } {
  const taken = items.filter((item) => id === undefined || idOf(item) === id);
  return { rest: items.filter((item) => !taken.includes(item)), taken };
}

function applyPositionPreview(preview: PlanPatchPositionPreview, sprintId: number): void {
  if (preview.remove) {
    removeDemoPosition(preview.taskId);
    if (preview.moveToSprintId !== undefined) moveDemoIssueToSprint(preview.taskId, preview.moveToSprintId);
    return;
  }
  if (preview.syncToTracker) moveDemoIssueToSprint(preview.taskId, sprintId);
  upsertDemoPosition({
    assignee_id: preview.assigneeId,
    duration: preview.duration,
    ...(preview.segments && preview.segments.length > 0
      ? {
          segments: preview.segments.map((segment) => ({
            duration: segment.duration,
            start_day: segment.startDay,
            start_part: segment.startPart,
          })),
        }
      : {}),
    start_day: preview.startDay,
    start_part: preview.startPart,
    task_id: preview.taskId,
  });
}

function movePositionPreview(draft: DemoAgentDraft, body: unknown): DemoFixtureResult {
  const moved = body as PlanPatchPositionPreview | undefined;
  const index = draft.positionPreviews.findIndex((preview) => preview.taskId === moved?.taskId);
  if (!moved || index < 0) return { data: { error: 'Preview not found' }, status: 404 };
  draft.positionPreviews[index] = { ...draft.positionPreviews[index], ...moved, remove: false };
  return ok({ count: 1, ok: true });
}

function handlePositionPreviews(
  draft: DemoAgentDraft,
  input: { body: unknown; method: string; params: URLSearchParams; sprintId: number }
): DemoFixtureResult | null {
  if (input.method === 'patch') return movePositionPreview(draft, input.body);
  if (input.method !== 'post' && input.method !== 'delete') return null;
  const taskId = input.method === 'post' ? stringField(input.body, 'taskId') : (input.params.get('taskId') ?? undefined);
  const { rest, taken } = takeFrom(draft.positionPreviews, taskId, (preview) => preview.taskId);
  draft.positionPreviews = rest;
  if (input.method === 'post') taken.forEach((preview) => applyPositionPreview(preview, input.sprintId));
  return ok({ count: taken.length, ok: true });
}

function applyGoalPreview(preview: PlanPatchGoalPreview): void {
  const goals = getDemoFixtureStore().goals[preview.goalType];
  if (preview.action === 'create') {
    const created: DemoGoal = { checked: preview.done, checklistItemType: preview.goalType, id: preview.goalId, text: preview.text };
    goals.push(created);
    return;
  }
  const index = goals.findIndex((goal) => goal.id === preview.goalId);
  if (index < 0) return;
  if (preview.action === 'delete') {
    goals.splice(index, 1);
    return;
  }
  goals[index] = { ...goals[index], checked: preview.done, text: preview.text };
}

function handleGoalPreviews(
  draft: DemoAgentDraft,
  input: { body: unknown; method: string; params: URLSearchParams }
): DemoFixtureResult | null {
  if (input.method !== 'post' && input.method !== 'delete') return null;
  const goalId = input.method === 'post' ? stringField(input.body, 'goalId') : (input.params.get('goalId') ?? undefined);
  const { rest, taken } = takeFrom(draft.goalPreviews, goalId, (preview) => preview.goalId);
  draft.goalPreviews = rest;
  if (input.method === 'post') taken.forEach(applyGoalPreview);
  return ok({ count: taken.length, ok: true });
}

/** Принять черновик заметки: обычный становится заметкой, замена правит оригинал или убирает его. */
function approveDraftNote(note: DemoCommentRow): void {
  const original = getDemoFixtureStore().comments.find((comment) => comment.id === note.replaces_comment_id);
  if (!original) {
    upsertDemoComment({ ...note, pending_approval: false });
    return;
  }
  removeDemoComment(note.id);
  if (note.replace_action === 'delete') {
    removeDemoComment(original.id);
    return;
  }
  upsertDemoComment({ ...original, assignee_id: note.assignee_id, color: note.color, day: note.day, part: note.part, text: note.text });
}

function pendingNotes(): DemoCommentRow[] {
  return getDemoFixtureStore().comments.filter((comment) => comment.pending_approval === true);
}

function handleDraftNotes(path: string, method: string): DemoFixtureResult | null {
  const approveOne = /^\/sprints\/\d+\/comments\/([^/]+)\/approve$/.exec(path);
  if (approveOne && method === 'post') {
    const note = pendingNotes().find((comment) => comment.id === decodeURIComponent(approveOne[1]));
    if (note) approveDraftNote(note);
    return ok({ success: true });
  }
  if (sprintIdOf(path, 'comments/pending') == null) return null;
  if (method === 'post') pendingNotes().forEach(approveDraftNote);
  if (method === 'delete') pendingNotes().forEach((note) => removeDemoComment(note.id));
  return ok({ success: true });
}

let demoMessageSeq = 0;

function userMessage(body: unknown, kind: AgentSessionMessage['kind']): AgentSessionMessage {
  demoMessageSeq += 1;
  const input = (body ?? {}) as Partial<Pick<AgentSessionMessage, 'mentions' | 'skill' | 'target'>>;
  return {
    authorKind: 'user',
    authorName: 'Demo User',
    createdAt: new Date().toISOString(),
    id: `demo-agent-message-${demoMessageSeq}`,
    kind,
    mentions: input.mentions ?? [],
    options: [],
    proposalId: null,
    replyTo: null,
    resolution: null,
    skill: input.skill ?? null,
    target: input.target ?? null,
    text: stringField(body, 'text') ?? '',
  };
}

function createSession(draft: DemoAgentDraft, sprintId: number, body: unknown): DemoFixtureResult {
  const request = userMessage(body, 'request');
  const session: AgentSession = {
    agentActivity: null,
    closedAt: null,
    context: {},
    createdAt: request.createdAt,
    id: `demo-agent-session-${demoMessageSeq}`,
    kind: stringField(body, 'kind') === 'dev' ? 'dev' : 'plan',
    messages: [request],
    origin: 'planner',
    ownerId: 'demo-user',
    scope: { kind: 'sprint', sprintId },
    sprintId,
    status: 'waiting_agent',
    taskId: stringField(body, 'taskId') ?? null,
    title: stringField(body, 'title') ?? request.text,
    updatedAt: request.createdAt,
  };
  draft.sessions = [session, ...draft.sessions];
  return ok({ session });
}

function hasPendingItems(draft: DemoAgentDraft): boolean {
  return draft.positionPreviews.length > 0 || draft.goalPreviews.length > 0 || pendingNotes().length > 0;
}

function handleSprintSessions(draft: DemoAgentDraft, sprintId: number, method: string, body: unknown): DemoFixtureResult {
  if (method === 'post') return createSession(draft, sprintId, body);
  return ok({
    agentAvailable: true,
    agentBrand: 'claude',
    draftSessionId: hasPendingItems(draft) ? draft.draftSessionId : null,
    sessions: draft.sessions,
  });
}

function addSessionMessage(session: AgentSession, body: unknown): void {
  const kind = stringField(body, 'kind');
  session.messages = [...session.messages, userMessage(body, kind === 'comment' || kind === 'redo' ? kind : 'message')];
  // 💬 к пункту копится до «переделать», остальные реплики зовут агента.
  if (kind !== 'comment') session.status = 'waiting_agent';
}

function setSessionStatus(session: AgentSession, body: unknown, now: string): void {
  session.status = stringField(body, 'status') === 'closed' ? 'closed' : 'waiting_agent';
  session.closedAt = session.status === 'closed' ? now : null;
}

function patchSession(session: AgentSession, method: string, body: unknown, tail: string, params: URLSearchParams): void {
  const now = new Date().toISOString();
  const action = `${method} ${tail}`;
  if (action === 'post /messages') addSessionMessage(session, body);
  if (action === 'delete /messages') session.messages = session.messages.filter((item) => item.id !== params.get('id'));
  if (action === 'patch ') setSessionStatus(session, body, now);
  session.updatedAt = now;
}

function handleSessionById(
  draft: DemoAgentDraft,
  input: { body: unknown; method: string; params: URLSearchParams; path: string }
): DemoFixtureResult | null {
  const match = /^\/agent-sessions\/([^/]+)(\/messages)?$/.exec(input.path);
  const session = match ? draft.sessions.find((item) => item.id === match[1]) : undefined;
  if (!match || !session) return null;
  patchSession(session, input.method, input.body, match[2] ?? '', input.params);
  draft.sessions = draft.sessions.map((item) => (item.id === session.id ? { ...session } : item));
  return ok({ session: { ...session } });
}

/** null — в демо нет черновика агента (`?agent=` не задан) или запрос не про него. */
export function handleDemoAgentDraft(
  path: string,
  method: string,
  params: URLSearchParams,
  body: unknown
): DemoFixtureResult | null {
  const draft = getDemoFixtureStore().agentDraft;
  if (!draft) return null;
  const sessionsSprintId = sprintIdOf(path, 'agent-sessions');
  if (sessionsSprintId != null) return handleSprintSessions(draft, sessionsSprintId, method, body);
  const positionsSprintId = sprintIdOf(path, 'plan-patch-previews');
  if (positionsSprintId != null) return handlePositionPreviews(draft, { body, method, params, sprintId: positionsSprintId });
  if (sprintIdOf(path, 'plan-patch-goal-previews') != null) return handleGoalPreviews(draft, { body, method, params });
  return handleDraftNotes(path, method) ?? handleSessionById(draft, { body, method, params, path });
}
