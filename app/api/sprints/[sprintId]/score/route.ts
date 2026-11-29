import { NextRequest, NextResponse } from 'next/server';

import {
  TRACKER_UPSTREAM_FORWARD_STATUSES,
  handleApiError,
} from '@/lib/api-error-handler';
import { getIssueTrackerProviderClientFromRequest } from '@/lib/issueTrackerProvider/clientFactory';
import { loadSprintBeerScore } from '@/lib/sprintMetrics/sprintMetricsService';
import { requireSprintRouteContext } from '@/lib/sprints/sprintRouteContext';

/**
 * GET /api/sprints/[sprintId]/score?boardId=1
 * Пивскор спринта из фактов метрик доски. `state: 'pending'` — факты ещё считаются, повторить запрос.
 */
export async function GET(request: NextRequest, route: { params: Promise<{ sprintId: string }> }) {
  try {
    const sprintContext = await requireSprintRouteContext(request, route.params);
    if (!('ctx' in sprintContext)) {
      return sprintContext.response;
    }
    const boardId = parseInt(request.nextUrl.searchParams.get('boardId') ?? '', 10);
    if (Number.isNaN(boardId) || boardId <= 0) {
      return NextResponse.json({ error: 'boardId must be a positive number' }, { status: 400 });
    }

    const issueTracker = await getIssueTrackerProviderClientFromRequest(request);
    const data = await loadSprintBeerScore({
      boardId,
      issueTracker,
      nowMs: Date.now(),
      organizationId: sprintContext.ctx.organizationId,
      sprintId: sprintContext.sprintId,
    });
    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error, 'fetch sprint score', {
      forwardStatuses: TRACKER_UPSTREAM_FORWARD_STATUSES,
    });
  }
}
