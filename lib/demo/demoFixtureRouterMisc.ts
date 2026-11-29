import type { DemoFixtureResult } from './demoFixtureRouterTypes';
import type { IssueLinkBatchEdge } from '@/lib/api/issues';
import type { PlannerTrackerField } from '@/lib/tracker/plannerTrackerFieldOptions';
import type { ChecklistItem, IssueChangelogWithComments, IssueComment } from '@/types/tracker';

import { buildHolidayZeroString } from './demoFixtureBurndown';
import { buildDemoIssueChangelogs } from './demoFixtureChangelog';
import { DEMO_DEV_DISPLAY } from './demoFixtureSeedTasks';
import { getDemoFixtureStore } from './demoFixtureStore';
import { DEMO_DEV_ALICE } from './demoIds';

function ok(data: unknown, status = 200): DemoFixtureResult {
  return { data, status };
}

function notFound(message = 'Not found'): DemoFixtureResult {
  return { data: { error: message }, status: 404 };
}

/** Каталог полей трекера на демо: названия для карточки и панели задачи. */
const DEMO_TRACKER_FIELDS: PlannerTrackerField[] = [
  { id: 'approvers', name: 'Approvers', schemaType: 'array' },
  { id: 'components', name: 'Components' },
  { id: 'designLink', name: 'Design link' },
  { id: 'needQaTest', name: 'Need QA test', options: ['Yes', 'No'] },
  { id: 'releaseDate', name: 'Release date', schemaType: 'date' },
  { id: 'releaseNotes', name: 'Release notes' },
];

/** То, что приходит только детальным запросом задачи: описание и чеклист. */
const DEMO_ISSUE_DETAILS: Record<string, { checklistItems: ChecklistItem[]; description: string }> = {
  'DEMO-107': {
    checklistItems: [
      { checked: true, checklistItemType: 'standard', id: 'demo-107-1', text: 'Layout for small screens' },
      { checked: true, checklistItemType: 'standard', id: 'demo-107-2', text: 'Saved cards list' },
      { checked: false, checklistItemType: 'standard', id: 'demo-107-3', text: 'Promo code field' },
    ],
    description:
      'Replace the full-screen checkout with a bottom sheet.\n\n- keep the cart visible behind the sheet\n- support saved cards and promo codes',
  },
};

/** Связи вне доски спринта: стрелок не дают, видны только в панели задачи. */
const DEMO_PANEL_LINKS: Record<string, Array<Omit<IssueLinkBatchEdge, 'fromIssueKey'>>> = {
  'DEMO-107': [
    { direction: 'inward', id: 'demo-panel-link-1', relationship: 'blocked_by', toIssueKey: 'DEMO-102' },
    { direction: 'inward', id: 'demo-panel-link-2', relationship: 'blocked_by', toIssueKey: 'DEMO-109' },
    {
      direction: 'outward',
      id: 'demo-panel-link-3',
      linkedStatus: 'Open',
      linkedSummary: 'Mobile: biometric confirm',
      relationship: 'relates',
      toIssueKey: 'DEMO-204',
    },
  ],
};

/** Связи задачи её глазами: стрелки доски (от блокирующей к блокируемой) и связи только для панели. */
function handleIssueLinks(path: string): DemoFixtureResult {
  const key = path.split('/')[2];
  const boardLinks: IssueLinkBatchEdge[] = [];
  for (const link of getDemoFixtureStore().links) {
    if (link.from_task_id === key) {
      boardLinks.push({ direction: 'outward', fromIssueKey: key, id: link.id, relationship: 'blocks', toIssueKey: link.to_task_id });
    } else if (link.to_task_id === key) {
      boardLinks.push({ direction: 'inward', fromIssueKey: key, id: link.id, relationship: 'blocked_by', toIssueKey: link.from_task_id });
    }
  }
  const panelLinks = (DEMO_PANEL_LINKS[key] ?? []).map((link) => ({ ...link, fromIssueKey: key }));
  return ok({ links: [...boardLinks, ...panelLinks] });
}

/** Комментарии задач на демо; новые из панели задачи дописываются сюда и живут до перезагрузки. */
const demoIssueComments: Record<string, IssueComment[]> = {
  'DEMO-107': [
    {
      createdAt: '2026-10-13T08:30:00.000Z',
      createdBy: { display: DEMO_DEV_DISPLAY.alice.name, id: DEMO_DEV_ALICE },
      id: 1,
      text: 'Promo codes API is ready on staging, see `POST /cart/promo`.',
      updatedAt: '2026-10-13T08:30:00.000Z',
    },
  ],
};

/** Лента задачи: история статусов из фикстуры и комментарии. */
function demoIssueActivity(key: string): IssueChangelogWithComments {
  return {
    changelog: buildDemoIssueChangelogs()[key]?.changelog ?? [],
    comments: demoIssueComments[key] ?? [],
  };
}

function handleAddIssueComment(path: string, body: unknown): DemoFixtureResult {
  const key = path.split('/')[2];
  const text = (body as { text?: string } | null)?.text?.trim() ?? '';
  const comments = demoIssueComments[key] ?? [];
  const now = new Date().toISOString();
  demoIssueComments[key] = [
    ...comments,
    { createdAt: now, createdBy: { display: 'Demo User', id: 'demo-user' }, id: comments.length + 100, text, updatedAt: now },
  ];
  return ok(demoIssueActivity(key), 201);
}

function handleIssueByKey(path: string): DemoFixtureResult {
  if (/^\/issues\/[^/]+\/links$/.test(path)) return handleIssueLinks(path);
  if (/^\/issues\/[^/]+\/changelog$/.test(path)) return ok(demoIssueActivity(path.split('/')[2]));
  const store = getDemoFixtureStore();
  const key = path.split('/')[2];
  const found = [...store.tasks, ...store.backlogTasks].find((t) => t.id === key);
  if (found) return ok({ ...found, ...DEMO_ISSUE_DETAILS[key] });
  return notFound();
}

/** Связь трекера между задачами: без `link` в ответе планер откатывает стрелку. */
function handleCreateIssueLink(path: string, body: unknown): DemoFixtureResult {
  const key = path.split('/')[2];
  const target = (body as { targetIssueKey?: string } | null)?.targetIssueKey ?? '';
  return ok({
    link: {
      direction: 'outward',
      id: `demo-link-${key}-${target}`,
      linkedIssueKey: target,
      relationship: 'relates',
    },
  });
}

/** Отметка пункта чеклиста на демо: меняется в фикстуре, чтобы повторный запрос задачи её не терял. */
function handleToggleChecklistItem(path: string, body: unknown): DemoFixtureResult | null {
  const match = /^\/issues\/([^/]+)\/checklist\/([^/]+)$/.exec(path);
  const item = match ? DEMO_ISSUE_DETAILS[match[1]]?.checklistItems.find((entry) => entry.id === match[2]) : undefined;
  if (!item) {
    return null;
  }
  item.checked = (body as { checked?: boolean } | null)?.checked === true;
  return ok({ success: true });
}

const ISSUE_POST_HANDLERS: Array<{
  handle: (path: string, body: unknown) => DemoFixtureResult;
  pattern: RegExp;
}> = [
  { handle: handleCreateIssueLink, pattern: /^\/issues\/[^/]+\/links$/ },
  { handle: handleAddIssueComment, pattern: /^\/issues\/[^/]+\/comments$/ },
  { handle: () => ok(buildDemoIssueChangelogs()), pattern: /^\/issues\/changelog$/ },
];

function handleIssues(path: string, method: string, body: unknown): DemoFixtureResult | null {
  if (!path.startsWith('/issues/')) return null;
  const post = method === 'post' ? ISSUE_POST_HANDLERS.find((handler) => handler.pattern.test(path)) : undefined;
  if (post) return post.handle(path, body);
  if (path === '/issues/parent-statuses' && method === 'get') {
    return ok({ statuses: {} });
  }
  if (method === 'get') return handleIssueByKey(path);
  if (method === 'patch' || method === 'post' || method === 'put') {
    return (method === 'patch' ? handleToggleChecklistItem(path, body) : null) ?? ok({ success: true });
  }
  return null;
}

const EMPTY_PREFIX_HANDLERS: Array<{
  match: (path: string) => boolean;
  response: unknown;
}> = [
  { match: (p) => p.startsWith('/users/'), response: { display: 'Demo User', id: 'demo-user' } },
  { match: (p) => p.startsWith('/queues/'), response: { types: [], key: 'DEMO', name: 'Demo' } },
  { match: (p) => p.startsWith('/screens/'), response: { fields: [] } },
];

function handleQuarterlyAndNotifications(path: string, method: string): DemoFixtureResult | null {
  if (path.startsWith('/quarterly-plans/') && method === 'get') {
    if (path.includes('availability')) {
      return ok({ events: getDemoFixtureStore().availabilityEvents });
    }
    return ok({ plan: null, features: [] });
  }
  if (path === '/release-horoscope/day' && method === 'get') return ok(null);
  if (path.startsWith('/notifications') && method === 'get') {
    return ok({ notifications: [], unreadCount: 0 });
  }
  if (path.startsWith('/notifications')) return ok({ ok: true });
  return null;
}

function handleEmptyCollections(path: string, method: string): DemoFixtureResult | null {
  const early = handleQuarterlyAndNotifications(path, method);
  if (early) return early;
  if (path === '/auth/myself' && method === 'get') {
    return ok({
      id: 'demo-user',
      display: 'Demo User',
      email: 'demo@beer-tracker.local',
    });
  }
  for (const handler of EMPTY_PREFIX_HANDLERS) {
    if (handler.match(path)) return ok(handler.response);
  }
  return null;
}

export function handleDemoMisc(
  path: string,
  method: string,
  params: URLSearchParams,
  body: unknown
): DemoFixtureResult | null {
  if (path === '/holidays/isdayoff' && method === 'get') {
    const date1 = params.get('date1') ?? '2026-10-13';
    const date2 = params.get('date2') ?? '2026-10-24';
    return ok(buildHolidayZeroString(date1, date2));
  }
  if (path === '/realtime/presence' && method === 'put') return ok({ applied: true });
  if (path === '/analytics/events' && method === 'post') return ok({ ok: true });
  if (path === '/planner-tracker-fields' && method === 'get') return ok({ fields: DEMO_TRACKER_FIELDS });

  return handleIssues(path, method, body) ?? handleEmptyCollections(path, method);
}
