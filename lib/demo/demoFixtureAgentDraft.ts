import type { DemoFixtureState } from './demoFixtureSeed';
import type { AgentSession, AgentSessionMessage } from '@/lib/agentSessions/agentSession';
import type { PlanPatchGoalPreview } from '@/lib/sprints/sprintPlanPatchGoalPreview';
import type { PlanPatchPositionPreview } from '@/lib/sprints/sprintPlanPatchPositionPreview';
import type { Task } from '@/types';

import {
  DEMO_DEV_ALICE,
  DEMO_DEV_BOB,
  DEMO_DEV_CAROL,
  DEMO_DEV_DANA,
  DEMO_DEV_ERIN,
  DEMO_SPRINT_ID,
  DEMO_SPRINT_NEXT_ID,
} from './demoIds';

/**
 * Черновик агента в демо (`/demo/planner?agent=draft`, `?agent=dense`): в бою его кладёт внешний агент
 * через MCP (`propose_plan_patch`), в демо агента нет — предложение приходит готовым из фикстуры.
 * `draft` — по одной правке каждого вида; `dense` — плотная доска и полтора десятка правок рядом:
 * на нём видно, читается ли предложение, когда правок много. Работает поверх обычного набора данных.
 */
type DemoAgentDraftVariant = 'dense' | 'draft';

export interface DemoAgentDraft {
  draftSessionId: string;
  goalPreviews: PlanPatchGoalPreview[];
  positionPreviews: PlanPatchPositionPreview[];
  sessions: AgentSession[];
}

export function demoAgentDraftVariantFromSearch(search: string): DemoAgentDraftVariant | null {
  const value = new URLSearchParams(search).get('agent');
  return value === 'draft' || value === 'dense' ? value : null;
}

const BRAND = 'claude' as const;
const SESSION_ID = 'a0000000-0000-4000-8000-0000000a6e01';
const PROPOSAL_ID = 'p7f3';
const REQUESTED_AT = '2026-10-16T08:40:00.000Z';
const DRAFTED_AT = '2026-10-16T08:42:00.000Z';

type PreviewInput = Partial<Pick<PlanPatchPositionPreview, 'changes' | 'moveToSprintId' | 'remove' | 'segments' | 'syncToTracker'>> & Pick<PlanPatchPositionPreview, 'assigneeId' | 'duration' | 'startDay' | 'taskId'>;

function preview(input: PreviewInput): PlanPatchPositionPreview {
  return { changes: [], clientBrand: BRAND, remove: false, startPart: 0, ...input };
}

/** Задачи второй недели: с ними в каждой строке по три-четыре карточки, как на живой доске. Спринт — 9 рабочих дней (0…8). */
const DENSE_TASKS: Array<{ assignee: string; day: number; duration: number; id: string; name: string; team: Task['team'] }> = [
  { assignee: DEMO_DEV_ALICE, day: 4, duration: 6, id: 'DEMO-121', name: 'Promo codes: stacking rules', team: 'Back' },
  { assignee: DEMO_DEV_ALICE, day: 6, duration: 3, id: 'DEMO-122', name: 'Cart API: tax rounding', team: 'Back' },
  { assignee: DEMO_DEV_ALICE, day: 7, duration: 6, id: 'DEMO-123', name: 'Promo admin: bulk import', team: 'Back' },
  { assignee: DEMO_DEV_BOB, day: 4, duration: 6, id: 'DEMO-124', name: 'Checkout UI: address step', team: 'Web' },
  { assignee: DEMO_DEV_BOB, day: 6, duration: 9, id: 'DEMO-125', name: 'Checkout UI: order summary', team: 'Web' },
  { assignee: DEMO_DEV_CAROL, day: 5, duration: 6, id: 'DEMO-126', name: 'Regression suite: refunds', team: 'QA' },
  { assignee: DEMO_DEV_DANA, day: 5, duration: 6, id: 'DEMO-128', name: 'Mobile: saved cards list', team: 'Web' },
  { assignee: DEMO_DEV_DANA, day: 7, duration: 6, id: 'DEMO-129', name: 'Mobile: 3-D Secure webview', team: 'Web' },
  { assignee: DEMO_DEV_ERIN, day: 7, duration: 3, id: 'DEMO-130', name: 'Webhook retries: backoff', team: 'Back' },
];

/** Перепланирование второй недели: почти каждая карточка сдвинута, часть — на день, поверх прежнего места. */
function densePositionPreviews(): PlanPatchPositionPreview[] {
  return [
    preview({ assigneeId: DEMO_DEV_ALICE, changes: ['schedule'], duration: 6, startDay: 4, taskId: 'DEMO-124' }),
    preview({ assigneeId: DEMO_DEV_ALICE, changes: ['schedule'], duration: 6, startDay: 6, taskId: 'DEMO-121' }),
    preview({ assigneeId: DEMO_DEV_ALICE, changes: ['schedule'], duration: 3, startDay: 8, taskId: 'DEMO-122' }),
    preview({ assigneeId: DEMO_DEV_ALICE, duration: 6, moveToSprintId: DEMO_SPRINT_NEXT_ID, remove: true, startDay: 7, taskId: 'DEMO-123' }),
    preview({ assigneeId: DEMO_DEV_BOB, changes: ['duration'], duration: 12, startDay: 1, taskId: 'DEMO-102' }),
    preview({ assigneeId: DEMO_DEV_BOB, changes: ['schedule', 'duration'], duration: 6, startDay: 7, taskId: 'DEMO-125' }),
    preview({ assigneeId: DEMO_DEV_BOB, duration: 6, startDay: 5, syncToTracker: true, taskId: 'DEMO-201' }),
    preview({ assigneeId: DEMO_DEV_CAROL, changes: ['schedule'], duration: 6, startDay: 4, taskId: 'DEMO-126' }),
    preview({ assigneeId: DEMO_DEV_CAROL, changes: ['schedule'], duration: 6, startDay: 7, taskId: 'DEMO-129' }),
    preview({ assigneeId: DEMO_DEV_DANA, changes: ['schedule'], duration: 6, startDay: 4, taskId: 'DEMO-108' }),
    preview({
      assigneeId: DEMO_DEV_DANA,
      changes: ['schedule', 'segments'],
      duration: 6,
      segments: [
        { duration: 3, startDay: 6, startPart: 0 },
        { duration: 3, startDay: 8, startPart: 0 },
      ],
      startDay: 6,
      taskId: 'DEMO-128',
    }),
    preview({ assigneeId: DEMO_DEV_ERIN, changes: ['duration'], duration: 9, startDay: 3, taskId: 'DEMO-110' }),
    preview({ assigneeId: DEMO_DEV_ERIN, changes: ['schedule'], duration: 3, startDay: 6, taskId: 'DEMO-130' }),
    preview({ assigneeId: DEMO_DEV_ERIN, duration: 3, remove: true, startDay: 8, taskId: 'DEMO-112' }),
    preview({ assigneeId: DEMO_DEV_ERIN, duration: 6, startDay: 7, taskId: 'DEMO-111' }),
  ];
}

/** По одной правке каждого вида (TC-191): перенос на другую дорожку, из бэклога, снятие, в другой спринт. */
function lightPositionPreviews(): PlanPatchPositionPreview[] {
  return [
    preview({ assigneeId: DEMO_DEV_CAROL, changes: ['schedule'], duration: 6, startDay: 5, taskId: 'DEMO-108' }),
    preview({ assigneeId: DEMO_DEV_ALICE, duration: 6, startDay: 5, syncToTracker: true, taskId: 'DEMO-201' }),
    preview({ assigneeId: DEMO_DEV_ERIN, duration: 3, remove: true, startDay: 8, taskId: 'DEMO-112' }),
    preview({ assigneeId: DEMO_DEV_ALICE, duration: 3, moveToSprintId: DEMO_SPRINT_NEXT_ID, remove: true, startDay: 3, taskId: 'DEMO-106' }),
  ];
}

type DemoCommentRow = DemoFixtureState['comments'][number];

function draftNote(row: Partial<DemoCommentRow> & Pick<DemoCommentRow, 'assignee_id' | 'day' | 'id' | 'text'>): DemoCommentRow {
  return {
    author_name: 'Demo User',
    client_brand: BRAND,
    color: 'yellow',
    created_at: DRAFTED_AT,
    height: 1,
    kind: 'text',
    part: 0,
    pending_approval: true,
    width: 4,
    x: 0,
    y: 0,
    ...row,
  };
}

function lightDraftNotes(): DemoCommentRow[] {
  return [
    draftNote({
      assignee_id: DEMO_DEV_CAROL,
      day: 7,
      id: 'demo-agent-note-1',
      text: 'Apple Pay button moves here: Margaret is free after the promo QA',
    }),
  ];
}

function denseDraftNotes(): DemoCommentRow[] {
  return [
    draftNote({
      assignee_id: DEMO_DEV_BOB,
      color: 'pink',
      day: 5,
      id: 'demo-agent-note-1',
      text: 'Guido is out Mon–Tue: address step goes to Linus',
    }),
    draftNote({
      assignee_id: DEMO_DEV_BOB,
      color: 'blue',
      day: 3,
      id: 'demo-agent-note-2',
      replace_action: 'update',
      replaces_comment_id: 'demo-note-2',
      text: 'Receipt copy approved by legal — merge after promo QA',
    }),
    draftNote({
      assignee_id: DEMO_DEV_ALICE,
      day: 2,
      id: 'demo-agent-note-3',
      replace_action: 'delete',
      replaces_comment_id: 'demo-note-1',
      text: 'Blocker: promo API contract still TBD with payments',
    }),
  ];
}

function goalPreviews(variant: DemoAgentDraftVariant): PlanPatchGoalPreview[] {
  const update: PlanPatchGoalPreview = {
    action: 'update',
    clientBrand: BRAND,
    done: false,
    goalId: 'goal-del-1',
    goalType: 'delivery',
    text: 'Checkout MVP behind flag for 10% of traffic',
  };
  if (variant === 'draft') {
    return [update];
  }
  return [
    update,
    {
      action: 'delete',
      clientBrand: BRAND,
      done: false,
      goalId: 'goal-del-3',
      goalType: 'delivery',
      text: 'Invoice email copy approved',
    },
    {
      action: 'create',
      clientBrand: BRAND,
      done: false,
      goalId: 'demo-agent-goal-1',
      goalType: 'delivery',
      text: 'Payouts report export ready for finance',
    },
  ];
}

function message(input: Partial<AgentSessionMessage> & Pick<AgentSessionMessage, 'authorKind' | 'createdAt' | 'id' | 'kind' | 'text'>): AgentSessionMessage {
  return {
    authorName: input.authorKind === 'user' ? 'Demo User' : null,
    mentions: [],
    options: [],
    proposalId: null,
    replyTo: null,
    resolution: null,
    skill: null,
    target: null,
    ...input,
  };
}

const SESSION_TEXT: Record<DemoAgentDraftVariant, { reply: string; request: string }> = {
  dense: {
    reply:
      'Rebalanced week two around Guido being out Mon–Tue. Address step goes to Linus, his queue shifts right, bulk import moves to Sprint 16. Order summary gets shorter and starts Thursday. Payouts export and saved payment methods come into the plan; chargeback notifications drop out.',
    request: 'Guido is out Monday and Tuesday next week. Rebalance week two so the checkout MVP still ships.',
  },
  draft: {
    reply:
      'Moved the Apple Pay button to Margaret, pulled saved payment methods from the backlog for Linus, dropped chargeback notifications and moved the double-charge fix to Sprint 16.',
    request: 'John is overloaded this week. Take one task off him and see what else fits.',
  },
};

function draftSession(variant: DemoAgentDraftVariant): AgentSession {
  const text = SESSION_TEXT[variant];
  return {
    agentActivity: null,
    closedAt: null,
    context: { sprintName: 'Sprint 15 — Checkout' },
    createdAt: REQUESTED_AT,
    id: SESSION_ID,
    kind: 'plan',
    messages: [
      message({ authorKind: 'user', createdAt: REQUESTED_AT, id: `${SESSION_ID}-m1`, kind: 'request', text: text.request }),
      message({
        authorKind: 'agent',
        clientBrand: BRAND,
        createdAt: DRAFTED_AT,
        id: `${SESSION_ID}-m2`,
        kind: 'draft',
        proposalId: PROPOSAL_ID,
        text: text.reply,
      }),
    ],
    origin: 'planner',
    ownerId: 'demo-user',
    scope: { kind: 'sprint', sprintId: DEMO_SPRINT_ID },
    sprintId: DEMO_SPRINT_ID,
    status: 'waiting_user',
    taskId: null,
    title: text.request,
    updatedAt: DRAFTED_AT,
  };
}

function denseTask(template: Task, row: (typeof DENSE_TASKS)[number], assigneeName: string | undefined): Task {
  return {
    ...template,
    assignee: row.assignee,
    assigneeName,
    id: row.id,
    link: `https://demo.local/issues/${row.id}`,
    name: row.name,
    originalStatus: 'open',
    originalStatusDisplay: 'Open',
    qaEngineer: undefined,
    qaEngineerName: undefined,
    status: 'todo',
    statusTypeKey: 'new',
    storyPoints: row.duration / 3,
    team: row.team,
    testPoints: 1,
  };
}

function addDenseBoard(state: DemoFixtureState): void {
  const template = state.tasks.find((task) => task.type === 'task');
  if (!template) return;
  const names = new Map(state.developers.map((developer) => [developer.id, developer.name]));
  for (const row of DENSE_TASKS) {
    state.tasks.push(denseTask(template, row, names.get(row.assignee)));
    state.positions.push({
      assignee_id: row.assignee,
      duration: row.duration,
      planned_duration: row.duration,
      planned_start_day: row.day,
      planned_start_part: 0,
      start_day: row.day,
      start_part: 0,
      task_id: row.id,
    });
  }
}

/** Кладёт черновик агента в свежий сид (мутирует и возвращает его). */
export function applyDemoAgentDraft(state: DemoFixtureState, variant: DemoAgentDraftVariant | null): DemoFixtureState {
  if (!variant) return state;
  if (variant === 'dense') addDenseBoard(state);
  state.comments.push(...(variant === 'dense' ? denseDraftNotes() : lightDraftNotes()));
  state.agentDraft = {
    draftSessionId: SESSION_ID,
    goalPreviews: goalPreviews(variant),
    positionPreviews: variant === 'dense' ? densePositionPreviews() : lightPositionPreviews(),
    sessions: [draftSession(variant)],
  };
  return state;
}
