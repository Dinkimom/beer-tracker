/**
 * Метрики спринтов доски: выбор спринтов в окне, чтение сохранённых, досчёт недостающих порциями.
 * Закончившийся спринт считается один раз и замораживается; открытый — пересчитывается не чаще TTL.
 */

import type { SprintBeerScoreResponse } from './sprintAchievements';
import type { StoredSprintMetrics } from './sprintMetricsRepository';
import type { BoardSprintMetrics } from './sprintMetricsTypes';
import type { IssueTrackerProviderClient } from '@/lib/issueTrackerProvider/types';
import type { SprintListItem } from '@/types/tracker';

import { loadSprintBurndownSource } from '@/lib/burndown/loadSprintBurndownSource';
import { isJiraProviderKind } from '@/lib/issueTrackerProvider/types';
import { isFinishedSprintStatus } from '@/lib/sprints/assigneeVelocity';
import { listBoardSprintsCached } from '@/lib/sprints/listBoardSprintsCached';
import { loadSprintTaskCompletionRules } from '@/lib/sprints/loadSprintTaskCompletionRules';
import { loadTrackerIntegrationForOrganization } from '@/lib/trackerIntegration';

import { DEFAULT_METRICS_QUARTERS, resolveMetricsWindowStartMs } from './aggregateSprintMetrics';
import { buildSprintBeerScoreResponse } from './sprintAchievements';
import { buildSprintIssueFacts } from './sprintIssueFacts';
import {
  listStoredSprintMetrics,
  tallySprintGoals,
  upsertSprintMetrics,
} from './sprintMetricsRepository';

const MS_PER_DAY = 24 * 60 * 60 * 1000;
/** Спринт замораживается через сутки после конца: поздние закрытия и перенос задач успевают попасть. */
const FREEZE_AFTER_END_MS = MS_PER_DAY;
/** Открытый спринт пересчитывается не чаще. */
const OPEN_SPRINT_TTL_MS = 15 * 60 * 1000;
/** Спринтов, считаемых параллельно (щадим rate limit трекера). */
const COMPUTE_CONCURRENCY = 2;
/** Спринт, расчёт которого упал, не повторяется это время — иначе `pending` не обнулится никогда. */
const FAILURE_COOLDOWN_MS = 30 * 60 * 1000;

/** Расчёт спринта дольше — в лог (обычно это медленный changelog трекера). */
const SLOW_SPRINT_MS = 5000;

const failedAt = new Map<string, number>();
/** Фоновый досчёт по доске: один на (организация, доска). */
const backfills = new Map<string, Promise<void>>();

function sprintStartMs(sprint: Pick<SprintListItem, 'startDate' | 'startDateTime'>): number {
  return Date.parse(sprint.startDateTime || sprint.startDate);
}

/** Начавшиеся спринты, стартовавшие не раньше окна, по дате старта. */
export function selectSprintsForMetrics(
  sprints: SprintListItem[],
  windowStartMs: number,
  nowMs: number
): SprintListItem[] {
  return sprints
    .filter((sprint) => {
      const start = sprintStartMs(sprint);
      return Number.isFinite(start) && start >= windowStartMs && start <= nowMs;
    })
    .sort((a, b) => sprintStartMs(a) - sprintStartMs(b));
}

/**
 * Запись «спринт идёт», а в трекере он уже закрыт (раньше даты конца): запись устарела целиком.
 * Такой спринт считается заново как несчитанный — клиент ждёт итог, а не видит прогноз.
 */
export function closedSinceComputed(
  stored: Pick<StoredSprintMetrics, 'open'> | undefined,
  sprint: Pick<SprintListItem, 'archived' | 'status'>
): boolean {
  return stored?.open === true && isFinishedSprintStatus(sprint);
}

/**
 * Фактический конец спринта. Закрытый в трекере раньше даты конца кончается в момент, когда расчёт
 * впервые увидел его закрытым (у трекеров нет общего поля «закрыт в»); дальше этот момент берётся из записи.
 */
export function resolveSprintEndMs(input: {
  endMs: number;
  finished: boolean;
  nowMs: number;
  previous: Pick<StoredSprintMetrics, 'endDate' | 'open'> | undefined;
}): number {
  if (!input.finished) return input.endMs;
  const previousEndMs = input.previous && !input.previous.open ? Date.parse(input.previous.endDate) : Number.NaN;
  return Math.min(input.endMs, Number.isFinite(previousEndMs) ? previousEndMs : input.nowMs);
}

export function needsRecompute(stored: StoredSprintMetrics | undefined, nowMs: number): boolean {
  if (!stored) return true;
  if (stored.frozen) return false;
  return nowMs - Date.parse(stored.computedAt) > OPEN_SPRINT_TTL_MS;
}

/** Сначала текущий спринт, потом история от новых к старым. */
function computeOrder(sprints: SprintListItem[]): SprintListItem[] {
  return [...sprints].reverse();
}

async function computeSprintRecord(input: {
  boardId: number;
  issueTracker: IssueTrackerProviderClient;
  nowMs: number;
  organizationId: string;
  previous: StoredSprintMetrics | undefined;
  sprint: SprintListItem;
}): Promise<StoredSprintMetrics> {
  const [integration, completionRules] = await Promise.all([
    loadTrackerIntegrationForOrganization(input.organizationId),
    loadSprintTaskCompletionRules(input.organizationId, input.issueTracker),
  ]);
  const source = await loadSprintBurndownSource({
    boardId: input.boardId,
    integration,
    issueTracker: input.issueTracker,
    organizationId: input.organizationId,
    sprintId: input.sprint.id,
  });
  const { sprintInfo } = source;
  const startMs = Date.parse(sprintInfo.startDateTime);
  // Статус — из списка спринтов: по нему же запись признаётся устаревшей (`closedSinceComputed`).
  const plannedEndMs = Date.parse(sprintInfo.endDateTime);
  const endMs = resolveSprintEndMs({
    endMs: plannedEndMs,
    finished: isFinishedSprintStatus(input.sprint),
    nowMs: input.nowMs,
    previous: input.previous,
  });
  const facts = buildSprintIssueFacts(source.realIssues, source.burndownIssues, {
    completionRules,
    endMs,
    nowMs: input.nowMs,
    sprintId: sprintInfo.id != null ? String(sprintInfo.id) : undefined,
    sprintName: sprintInfo.name ?? '',
    startMs,
  });
  return {
    computedAt: new Date(input.nowMs).toISOString(),
    endDate: endMs < plannedEndMs ? new Date(endMs).toISOString() : sprintInfo.endDateTime,
    facts,
    frozen: input.nowMs > endMs + FREEZE_AFTER_END_MS,
    name: sprintInfo.name,
    open: input.nowMs < endMs,
    sprintId: sprintInfo.id,
    startDate: sprintInfo.startDateTime,
  };
}

function failureKey(organizationId: string, boardId: number, sprintId: number): string {
  return `${organizationId}:${boardId}:${sprintId}`;
}

function recentlyFailed(key: string, nowMs: number): boolean {
  const at = failedAt.get(key);
  return at != null && nowMs - at < FAILURE_COOLDOWN_MS;
}

interface LoadBoardSprintMetricsInput {
  boardId: number;
  issueTracker: IssueTrackerProviderClient;
  nowMs: number;
  organizationId: string;
  quarters?: number;
}

async function computeQueue(
  input: LoadBoardSprintMetricsInput,
  queue: SprintListItem[],
  stored: Map<number, StoredSprintMetrics>
): Promise<void> {
  const pendingQueue = [...queue];
  const worker = async () => {
    while (pendingQueue.length > 0) {
      const sprint = pendingQueue.shift() as SprintListItem;
      const key = failureKey(input.organizationId, input.boardId, sprint.id);
      try {
        const sprintStartedAt = Date.now();
        const record = await computeSprintRecord({ ...input, previous: stored.get(sprint.id), sprint });
        await upsertSprintMetrics({ boardId: input.boardId, organizationId: input.organizationId, record });
        const tookMs = Date.now() - sprintStartedAt;
        if (tookMs > SLOW_SPRINT_MS) {
          console.warn(
            `[sprint-metrics] slow sprint: board ${input.boardId} sprint ${sprint.id}, ${record.facts.length} facts, ${tookMs}ms`
          );
        }
      } catch (error) {
        failedAt.set(key, Date.now());
        console.error(`[sprint-metrics] board ${input.boardId} sprint ${sprint.id} failed:`, error);
      }
    }
  };
  await Promise.all(Array.from({ length: COMPUTE_CONCURRENCY }, worker));
}

function startBackfill(
  input: LoadBoardSprintMetricsInput,
  queue: SprintListItem[],
  stored: Map<number, StoredSprintMetrics>
): void {
  const key = `${input.organizationId}:${input.boardId}`;
  if (backfills.has(key) || queue.length === 0) return;
  const job = computeQueue(input, queue, stored)
    .catch((error: unknown) => console.error(`[sprint-metrics] backfill board ${input.boardId} failed:`, error))
    .finally(() => backfills.delete(key));
  backfills.set(key, job);
}

/**
 * Отдаёт сохранённые записи сразу; недостающие и устаревшие спринты досчитываются в фоне
 * (`pending` — сколько спринтов ещё без записи, клиент повторяет запрос).
 */
export async function loadBoardSprintMetrics(input: LoadBoardSprintMetricsInput): Promise<BoardSprintMetrics> {
  const { boardId, organizationId, nowMs } = input;
  const windowStartMs = resolveMetricsWindowStartMs(input.quarters ?? DEFAULT_METRICS_QUARTERS, nowMs);
  const sprints = selectSprintsForMetrics(
    await listBoardSprintsCached(input.issueTracker, boardId),
    windowStartMs,
    nowMs
  );
  const sprintIds = sprints.map((sprint) => sprint.id);
  const stored = await listStoredSprintMetrics({ boardId, organizationId, sprintIds });
  for (const sprint of sprints) {
    if (closedSinceComputed(stored.get(sprint.id), sprint)) stored.delete(sprint.id);
  }

  const queue = computeOrder(sprints).filter(
    (sprint) =>
      needsRecompute(stored.get(sprint.id), nowMs) &&
      !recentlyFailed(failureKey(organizationId, boardId, sprint.id), nowMs)
  );
  const pending = queue.filter((sprint) => !stored.has(sprint.id)).length;
  startBackfill(input, queue, stored);

  const goals = await tallySprintGoals({ organizationId, sprintIds });
  const records = sprints
    .map((sprint) => stored.get(sprint.id))
    .filter((record): record is StoredSprintMetrics => record != null)
    .map((record) => ({ ...record, goals: goals.get(record.sprintId) ?? { done: 0, total: 0 } }));

  return {
    pending,
    records,
    windowStart: new Date(windowStartMs).toISOString(),
  };
}

/**
 * Пивскор спринта по тем же сохранённым фактам, что и дашборд метрик.
 * Jira не отдаёт историю поля «спринт» — стабильность объёма для неё не считается.
 */
export async function loadSprintBeerScore(
  input: LoadBoardSprintMetricsInput & { sprintId: number }
): Promise<SprintBeerScoreResponse> {
  const metrics = await loadBoardSprintMetrics(input);
  return buildSprintBeerScoreResponse(
    metrics,
    input.sprintId,
    !isJiraProviderKind(input.issueTracker.providerKind)
  );
}
