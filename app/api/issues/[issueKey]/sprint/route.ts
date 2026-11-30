import { NextRequest, NextResponse } from 'next/server';

import { invalidateCache } from '@/lib/cache';
import { resolveIssueRouteParams } from '@/lib/issues/issueRouteParams';
import { completeIssueSprintMembershipChange } from '@/lib/issues/issueSprintMembershipRealtime';
import { getIssueTrackerProviderClientFromRequest } from '@/lib/issueTrackerProvider/clientFactory';
import {
  AddIssueToSprintSchema,
  UpdateIssueSprintSchema,
  formatValidationError,
  validateRequest,
} from '@/lib/validation';

function invalidateBacklogCaches(boardIds: number[]): void {
  for (const boardId of boardIds) {
    invalidateCache.backlog(boardId);
  }
}

/**
 * Замер этапов в заголовке `Server-Timing` (виден в DevTools → Network → Timing): сколько ушло на сам
 * перенос в трекере и сколько — на то, что идёт следом (снимок задачи, статусы спринтов, доски).
 */
function startSprintChangeTiming() {
  const startedAt = performance.now();
  let trackerDoneAt = startedAt;
  return {
    success(): NextResponse {
      const tracker = Math.round(trackerDoneAt - startedAt);
      const followUp = Math.round(performance.now() - trackerDoneAt);
      return NextResponse.json(
        { success: true },
        { headers: { 'Server-Timing': `tracker;dur=${tracker}, follow-up;dur=${followUp}` } }
      );
    },
    trackerDone(): void {
      trackerDoneAt = performance.now();
    },
  };
}

function parsePositiveSprintId(raw: string): number | null {
  const sprintId = Number.parseInt(raw, 10);
  if (!Number.isInteger(sprintId) || sprintId <= 0) {
    return null;
  }
  return sprintId;
}

function sprintIdsFromReplacePayload(sprints: Array<{ id: string }>): number[] {
  return sprints
    .map((sprint) => Number.parseInt(sprint.id, 10))
    .filter((id) => Number.isInteger(id) && id > 0);
}

function normalizeReplaceSprintId(value: unknown): { id: string } {
  if (typeof value === 'string' || typeof value === 'number') {
    return { id: String(value) };
  }
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return { id: String((value as { id: unknown }).id) };
  }
  throw new Error(`Invalid sprint format: ${JSON.stringify(value)}`);
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ issueKey: string }> | { issueKey: string } }
) {
  try {
    const issueRoute = await resolveIssueRouteParams(params);
    if ('response' in issueRoute) {
      return issueRoute.response;
    }
    const { issueKey } = issueRoute;

    const body = await request.json();
    const validation = validateRequest(AddIssueToSprintSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: formatValidationError(validation.error),
        },
        { status: 400 }
      );
    }

    const { sprintId } = validation.data;
    const timing = startSprintChangeTiming();
    const issueTracker = await getIssueTrackerProviderClientFromRequest(request);
    const result = await issueTracker.addIssueToSprint(issueKey, sprintId);
    timing.trackerDone();

    invalidateBacklogCaches(result.backlogBoardIds);
    await completeIssueSprintMembershipChange({
      addedSprintIds: [sprintId],
      issueKey,
      issueTracker,
      removedSprintIds: result.affectedSprintIds.filter((id) => id !== sprintId),
      request,
    });

    return timing.success();
  } catch (error) {
    console.error('Error updating issue sprint:', error);
    return NextResponse.json(
      { error: 'Failed to update issue sprint' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ issueKey: string }> | { issueKey: string } }
) {
  try {
    const issueRoute = await resolveIssueRouteParams(params);
    if ('response' in issueRoute) {
      return issueRoute.response;
    }
    const { issueKey } = issueRoute;
    const sprintIdRaw = request.nextUrl.searchParams.get('sprintId');

    if (!sprintIdRaw) {
      return NextResponse.json(
        { error: 'sprintId is required' },
        { status: 400 }
      );
    }

    const timing = startSprintChangeTiming();
    const issueTracker = await getIssueTrackerProviderClientFromRequest(request);
    const result = await issueTracker.removeIssueFromSprint(issueKey, sprintIdRaw);
    timing.trackerDone();
    const removedSprintId = parsePositiveSprintId(sprintIdRaw);

    invalidateBacklogCaches(result.backlogBoardIds);
    await completeIssueSprintMembershipChange({
      addedSprintIds: [],
      issueKey,
      issueTracker,
      removedSprintIds: removedSprintId ? [removedSprintId] : result.affectedSprintIds,
      request,
    });

    return timing.success();
  } catch (error) {
    console.error('Error removing issue from sprint:', error);
    return NextResponse.json(
      { error: 'Failed to remove issue from sprint' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ issueKey: string }> | { issueKey: string } }
) {
  try {
    const issueRoute = await resolveIssueRouteParams(params);
    if ('response' in issueRoute) {
      return issueRoute.response;
    }
    const { issueKey } = issueRoute;

    const body = await request.json();
    const validation = validateRequest(UpdateIssueSprintSchema, body);
    if (!validation.success) {
      return NextResponse.json(
        {
          error: 'Validation failed',
          details: formatValidationError(validation.error),
        },
        { status: 400 }
      );
    }

    const sprintIds = validation.data.sprint.map(normalizeReplaceSprintId);
    const nextSprintIds = sprintIdsFromReplacePayload(sprintIds);
    const timing = startSprintChangeTiming();
    const issueTracker = await getIssueTrackerProviderClientFromRequest(request);
    const result = await issueTracker.replaceIssueSprints(issueKey, sprintIds);
    timing.trackerDone();

    invalidateBacklogCaches(result.backlogBoardIds);
    await completeIssueSprintMembershipChange({
      addedSprintIds: nextSprintIds,
      issueKey,
      issueTracker,
      removedSprintIds: result.affectedSprintIds.filter((id) => !nextSprintIds.includes(id)),
      request,
    });

    return timing.success();
  } catch (error) {
    console.error('Error updating issue sprint:', error);
    return NextResponse.json(
      { error: 'Failed to update issue sprint' },
      { status: 500 }
    );
  }
}
