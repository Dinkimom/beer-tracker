import type { IssueTrackerProviderClient } from '@/lib/issueTrackerProvider/types';
import type { BatchPositionsSchema } from '@/lib/validation';
import type { PhaseSegment } from '@/types';
import type { NextRequest } from 'next/server';
import type { z } from 'zod';

import { getIssueTrackerProviderClientFromRequest } from '@/lib/issueTrackerProvider/clientFactory';
import {
  getPlannedCellRangeDateRange,
  getPlannedPositionCellRange,
} from '@/lib/planner-timeline';
import { isEphemeralPlannerPositionId } from '@/lib/planner/ephemeralPlannerPositionId';
import { isPlannerCommentLinkEndpoint } from '@/lib/planner/plannerLinkPersistence';
import { buildSyntheticQaTaskId } from '@/lib/qaTaskIdentity';
import { resolvePlannerAssigneeIdForTrackerSync, resolvePlannerAssigneeIdsForTrackerSync } from '@/lib/staffTeams/resolvePlannerAssigneeForTrackerSync';
import { clearCachedSprintIssueScheduleDates } from '@/lib/trackerApi/sprintIssuesCache';
import { loadTrackerIntegrationForTrackerPatch } from '@/lib/trackerIntegration';
import { buildIssueAssigneePatch } from '@/lib/trackerIntegration/buildIssueAssigneePatch';
import { resolveSprintTimelineWorkingDaysCount } from '@/utils/dateUtils';

import { loadOrgPlannerScale } from './loadOrgPlannerScale';
import {
  clearTaskPositionsForSprint,
  loadPersistedPositionsForPlannedSync,
  type PersistedPositionForSync,
  type TaskPositionSegmentInput,
} from './taskPositionsRepository';

interface PlannedDateSyncPosition {
  devTaskKey?: string;
  duration: number;
  isQa?: boolean | null;
  plannedDuration?: number | null;
  plannedStartDay?: number | null;
  plannedStartPart?: number | null;
  segments?: PhaseSegment[] | null;
  taskId: string;
}

type BatchPosition = z.infer<typeof BatchPositionsSchema>['positions'][number];

/** Клиент трекера лениво: из запроса (токен пользователя) или по организации (агент). */
type GetIssueTracker = () => Promise<IssueTrackerProviderClient>;

function issueTrackerFromRequest(request: Request): GetIssueTracker {
  return () => getIssueTrackerProviderClientFromRequest(request);
}

/** Что не удалось записать в трекер после сохранения позиции (запись в БД при этом остаётся). */
export interface TrackerSyncFailure {
  field: 'assignee' | 'dates';
  issueKey: string;
}

function issueKeyForPosition(position: { devTaskKey?: string; isQa?: boolean | null; taskId: string }): string {
  return position.isQa && position.devTaskKey ? position.devTaskKey : position.taskId;
}

/** Тело ответа роута позиций: отказы синка в трекер — только если они есть. */
export function withTrackerSyncFailures<T extends object>(
  body: T,
  failures: readonly TrackerSyncFailure[]
): T & { trackerSyncFailures?: TrackerSyncFailure[] } {
  return failures.length > 0 ? { ...body, trackerSyncFailures: [...failures] } : body;
}

function datesFailuresFor(issueKeys: Iterable<string>): TrackerSyncFailure[] {
  return [...new Set(issueKeys)].map((issueKey) => ({ field: 'dates', issueKey }));
}

function toIsoDateOnlyLocal(date: Date): string {
  const y = date.getFullYear();
  const m = (date.getMonth() + 1).toString().padStart(2, '0');
  const d = date.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addGroupTaskId(groups: Map<string, Set<string>>, issueKey: string, taskId: string): void {
  const group = groups.get(issueKey) ?? new Set<string>();
  group.add(taskId);
  groups.set(issueKey, group);
}

function buildIssueTaskGroups(positions: PlannedDateSyncPosition[]): Map<string, Set<string>> {
  const groups = new Map<string, Set<string>>();

  positions.forEach((position) => {
    if (!getPlannedPositionCellRange(position)) {
      return;
    }

    const isSyntheticQa = position.isQa && position.devTaskKey;
    const issueKey = isSyntheticQa ? position.devTaskKey! : position.taskId;

    addGroupTaskId(groups, issueKey, position.taskId);

    if (isSyntheticQa) {
      addGroupTaskId(groups, issueKey, issueKey);
    } else if (!position.isQa) {
      addGroupTaskId(groups, issueKey, buildSyntheticQaTaskId(issueKey));
    }
  });

  return groups;
}

export async function syncPlannedDatesToTracker({
  getIssueTracker,
  organizationId,
  positions,
  sprintId,
}: {
  getIssueTracker: GetIssueTracker;
  organizationId: string;
  positions: PlannedDateSyncPosition[];
  sprintId: number;
}): Promise<TrackerSyncFailure[]> {
  const groups = buildIssueTaskGroups(positions);
  if (groups.size === 0) {
    return [];
  }

  const relatedTaskIds = Array.from(new Set(Array.from(groups.values()).flatMap((ids) => [...ids])));
  const persistedPositions = await loadPersistedPositionsForPlannedSync({ organizationId, sprintId, taskIds: relatedTaskIds });
  // Ячейки → даты по сетке дня организации: активной шкалы планера на сервере нет.
  const { timeslotsPerDay: partsPerDay } = await loadOrgPlannerScale(organizationId);
  const issueTracker = await getIssueTracker();
  const sprintInfo = await issueTracker.getSprint(sprintId);
  const sprintStartDate = new Date(sprintInfo.startDate);
  sprintStartDate.setHours(0, 0, 0, 0);
  const workingDaysCount = resolveSprintTimelineWorkingDaysCount(
    sprintInfo.startDate,
    sprintInfo.endDate,
    10
  );

  const failures: TrackerSyncFailure[] = [];
  await Promise.all(
    Array.from(groups.entries()).map(async ([issueKey, taskIds]) => {
      const ranges = Array.from(taskIds)
        .map((taskId) => persistedPositions.get(taskId))
        .filter((position): position is PersistedPositionForSync => position != null)
        .map((position) => getPlannedPositionCellRange(position, partsPerDay))
        .filter((range): range is { endCell: number; startCell: number } => range != null);

      if (ranges.length === 0) {
        return;
      }

      const dateRange = getPlannedCellRangeDateRange(
        {
          endCell: Math.max(...ranges.map((range) => range.endCell)),
          startCell: Math.min(...ranges.map((range) => range.startCell)),
        },
        sprintStartDate,
        workingDaysCount,
        partsPerDay
      );

      if (!dateRange) {
        return;
      }

      const start = toIsoDateOnlyLocal(dateRange.startDate);
      const deadline = toIsoDateOnlyLocal(dateRange.endDate);
      try {
        await issueTracker.updateIssue(issueKey, { deadline, start });
      } catch (err) {
        console.warn(
          `[sync planned dates → tracker] ${issueKey}: start+deadline failed, retrying deadline`,
          err
        );
        try {
          await issueTracker.updateIssue(issueKey, { deadline });
        } catch (retryErr) {
          console.error(`[sync planned dates → tracker] ${issueKey}`, retryErr);
          failures.push({ field: 'dates', issueKey });
        }
      }
    })
  );
  return failures;
}

export async function trySyncPositionAssigneeToTracker(input: {
  assigneeId: string;
  devTaskKey: string | undefined;
  isQa: boolean | undefined;
  logLabel: string;
  organizationId: string;
  request: NextRequest;
  syncAssignee?: boolean;
  taskId: string;
}): Promise<TrackerSyncFailure[]> {
  if (input.syncAssignee === false) {
    return [];
  }

  const trackerAssigneeId = await resolvePlannerAssigneeIdForTrackerSync(
    input.organizationId,
    input.assigneeId
  );
  if (!trackerAssigneeId) {
    return [];
  }

  try {
    const issueTracker = await getIssueTrackerProviderClientFromRequest(input.request);
    const integration = await loadTrackerIntegrationForTrackerPatch(input.organizationId);
    const issueKeyToUpdate = input.isQa && input.devTaskKey ? input.devTaskKey : input.taskId;
    const patch = buildIssueAssigneePatch(trackerAssigneeId, input.isQa ?? false, integration);
    await issueTracker.updateIssue(issueKeyToUpdate, patch);
    return [];
  } catch (err) {
    console.error(`[sync assignee → tracker] ${input.logLabel}`, err);
    return [{ field: 'assignee', issueKey: issueKeyForPosition(input) }];
  }
}

export async function trySyncPositionPlannedDates(input: {
  devTaskKey: string | undefined;
  duration: number;
  isQa: boolean | undefined;
  logLabel: string;
  organizationId: string;
  plannedDuration: number | null | undefined;
  plannedStartDay: number | null | undefined;
  plannedStartPart: number | null | undefined;
  request: NextRequest;
  segments?: TaskPositionSegmentInput[];
  sprintId: number;
  taskId: string;
}): Promise<TrackerSyncFailure[]> {
  if (input.plannedStartDay == null || input.plannedStartPart == null) {
    return [];
  }

  try {
    return await syncPlannedDatesToTracker({
      positions: [
        {
          devTaskKey: input.devTaskKey,
          duration: input.duration,
          isQa: input.isQa,
          plannedDuration: input.plannedDuration,
          plannedStartDay: input.plannedStartDay,
          plannedStartPart: input.plannedStartPart,
          segments: input.segments,
          taskId: input.taskId,
        },
      ],
      getIssueTracker: issueTrackerFromRequest(input.request),
      organizationId: input.organizationId,
      sprintId: input.sprintId,
    });
  } catch (err) {
    console.error(`[sync planned dates → tracker] ${input.logLabel}`, err);
    return datesFailuresFor([issueKeyForPosition(input)]);
  }
}

export async function syncPutPositionSideEffects(input: {
  assigneeId: unknown;
  devTaskKey: string | undefined;
  duration: unknown;
  isQa: boolean;
  organizationId: string;
  plannedDuration: unknown;
  plannedStartDay: unknown;
  plannedStartPart: unknown;
  request: NextRequest;
  sprintId: number;
  taskId: string;
}): Promise<TrackerSyncFailure[]> {
  const failures: TrackerSyncFailure[] = [];
  if (input.assigneeId != null) {
    failures.push(...await trySyncPositionAssigneeToTracker({
      assigneeId: input.assigneeId as string,
      devTaskKey: input.devTaskKey,
      isQa: input.isQa,
      logLabel: 'PUT /sprints/.../positions',
      organizationId: input.organizationId,
      request: input.request,
      taskId: input.taskId,
    }));
  }

  failures.push(...await trySyncPositionPlannedDates({
    devTaskKey: input.devTaskKey,
    duration: input.duration as number,
    isQa: input.isQa,
    logLabel: 'PUT /sprints/.../positions',
    organizationId: input.organizationId,
    plannedDuration: input.plannedDuration as number | null | undefined,
    plannedStartDay: input.plannedStartDay as number | null | undefined,
    plannedStartPart: input.plannedStartPart as number | null | undefined,
    request: input.request,
    sprintId: input.sprintId,
    taskId: input.taskId,
  }));
  return failures;
}

export async function syncBatchAssigneesToTracker(input: {
  organizationId: string;
  positions: BatchPosition[];
  request: NextRequest;
}): Promise<TrackerSyncFailure[]> {
  const toSync = input.positions.filter((pos) => pos.syncAssignee ?? true);
  if (toSync.length === 0) {
    return [];
  }

  const failures: TrackerSyncFailure[] = [];
  try {
    const resolved = await resolvePlannerAssigneeIdsForTrackerSync(
      input.organizationId,
      toSync.map((p) => p.assigneeId)
    );
    const issueTracker = await getIssueTrackerProviderClientFromRequest(input.request);
    const integration = await loadTrackerIntegrationForTrackerPatch(input.organizationId);
    await Promise.all(
      toSync.map(async (pos) => {
        const trackerAssigneeId = resolved.get(pos.assigneeId);
        if (!trackerAssigneeId) {
          return;
        }
        const issueKeyToUpdate = pos.isQa && pos.devTaskKey ? pos.devTaskKey : pos.taskId;
        const isQa = pos.isQa ?? false;
        const patch = buildIssueAssigneePatch(trackerAssigneeId, isQa, integration);
        try {
          await issueTracker.updateIssue(issueKeyToUpdate, patch);
        } catch (err) {
          console.error(
            `[sync assignee → tracker] Failed to update assignee for ${issueKeyToUpdate}:`,
            err
          );
          failures.push({ field: 'assignee', issueKey: issueKeyToUpdate });
        }
      })
    );
    return failures;
  } catch (err) {
    console.error('[sync assignee → tracker] POST /sprints/.../positions/batch', err);
    return [...new Set(toSync.map(issueKeyForPosition))].map((issueKey) => ({
      field: 'assignee',
      issueKey,
    }));
  }
}

export async function syncBatchPlannedDatesToTracker(input: {
  organizationId: string;
  positions: BatchPosition[];
  request: NextRequest;
  sprintId: number;
}): Promise<TrackerSyncFailure[]> {
  const toSyncDates = input.positions.filter(
    (pos) => pos.plannedStartDay != null && pos.plannedStartPart != null
  );
  if (toSyncDates.length === 0) {
    return [];
  }

  try {
    return await syncPlannedDatesToTracker({
      getIssueTracker: issueTrackerFromRequest(input.request),
      positions: toSyncDates,
      organizationId: input.organizationId,
      sprintId: input.sprintId,
    });
  } catch (err) {
    console.error('[sync planned dates → tracker] POST /sprints/.../positions/batch', err);
    return datesFailuresFor(toSyncDates.map(issueKeyForPosition));
  }
}

/** Ключ задачи трекера для позиции; null — заметка, локальная карточка и т.п. */
export function resolvePositionIssueKey(input: {
  devTaskKey?: string;
  isQa?: boolean;
  taskId: string;
}): string | null {
  const issueKey =
    input.isQa && input.devTaskKey?.trim() ? input.devTaskKey.trim() : input.taskId.trim();
  if (!issueKey || isEphemeralPlannerPositionId(issueKey) || isPlannerCommentLinkEndpoint(issueKey)) {
    return null;
  }
  return issueKey;
}

/**
 * Задачу сняли с доски: если у issue не осталось плановых позиций в спринте —
 * чистим start/deadline в трекере (иначе fallback снова положит карточку).
 * Если sibling (dev/QA) ещё на плане — пересчитываем даты по оставшимся.
 */
export async function syncPlannedDatesAfterRemoval(input: {
  getIssueTracker: GetIssueTracker;
  issueKey: string;
  logLabel: string;
  organizationId: string;
  sprintId: number;
}): Promise<TrackerSyncFailure[]> {
  const { issueKey } = input;
  try {
    const relatedTaskIds = [issueKey, buildSyntheticQaTaskId(issueKey)];
    const persisted = await loadPersistedPositionsForPlannedSync({ organizationId: input.organizationId, sprintId: input.sprintId, taskIds: relatedTaskIds });
    const remaining: PlannedDateSyncPosition[] = [];
    for (const position of persisted.values()) {
      if (!getPlannedPositionCellRange(position)) {
        continue;
      }
      remaining.push({
        duration: position.duration,
        plannedDuration: position.plannedDuration,
        plannedStartDay: position.plannedStartDay,
        plannedStartPart: position.plannedStartPart,
        segments: position.segments,
        taskId: position.taskId,
        ...(position.taskId === issueKey
          ? { isQa: false }
          : { isQa: true, devTaskKey: issueKey }),
      });
    }

    if (remaining.length > 0) {
      return await syncPlannedDatesToTracker({
        getIssueTracker: input.getIssueTracker,
        positions: remaining,
        organizationId: input.organizationId,
        sprintId: input.sprintId,
      });
    }

    const issueTracker = await input.getIssueTracker();
    await issueTracker.updateIssue(issueKey, { deadline: null, start: null });
    clearCachedSprintIssueScheduleDates(input.organizationId, input.sprintId, issueKey);
    return [];
  } catch (err) {
    console.error(`[sync planned dates → tracker] ${input.logLabel}`, err);
    return datesFailuresFor([issueKey]);
  }
}

/** После DELETE позиции из планера. */
export function trySyncPlannedDatesAfterPositionDelete(input: {
  devTaskKey?: string;
  isQa?: boolean;
  logLabel: string;
  organizationId: string;
  request: NextRequest;
  sprintId: number;
  taskId: string;
}): Promise<TrackerSyncFailure[]> {
  const issueKey = resolvePositionIssueKey(input);
  if (!issueKey) {
    return Promise.resolve([]);
  }
  return syncPlannedDatesAfterRemoval({
    getIssueTracker: issueTrackerFromRequest(input.request),
    issueKey,
    logLabel: input.logLabel,
    organizationId: input.organizationId,
    sprintId: input.sprintId,
  });
}

/**
 * «Вернуть все задачи»: снимает все карточки спринта с доски и очищает сроки снятых задач в трекере.
 * Ошибки трекера не откатывают очистку доски — возвращаются как `trackerSyncFailures`.
 */
export async function clearSprintBoardPositions(input: {
  organizationId: string;
  request: NextRequest;
  sprintId: number;
}): Promise<TrackerSyncFailure[]> {
  const removedTaskIds = await clearTaskPositionsForSprint(input);
  const issueKeys = [
    ...new Set(
      removedTaskIds
        .map((taskId) => resolvePositionIssueKey({ taskId }))
        .filter((key): key is string => key != null)
    ),
  ];
  const getIssueTracker = issueTrackerFromRequest(input.request);
  const results = await Promise.all(
    issueKeys.map((issueKey) =>
      syncPlannedDatesAfterRemoval({
        getIssueTracker,
        issueKey,
        logLabel: 'DELETE /sprints/.../positions/clear',
        organizationId: input.organizationId,
        sprintId: input.sprintId,
      })
    )
  );
  return results.flat();
}
