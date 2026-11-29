import { NextRequest, NextResponse } from 'next/server';

import { TRACKER_UPSTREAM_FORWARD_STATUSES, handleApiError } from '@/lib/api-error-handler';
import { resolveTenantIssueRoute } from '@/lib/issues/issueRouteParams';
import { getIssueTrackerProviderClientFromRequest } from '@/lib/issueTrackerProvider/clientFactory';
import { rejectUnsupportedIssueTrackerCapability } from '@/lib/issueTrackerProvider/issueTrackerCapabilityRoute';
import { upsertIssueChangelogCacheRow } from '@/lib/snapshots';
import { AddIssueCommentSchema, formatValidationError, validateRequest } from '@/lib/validation';

/**
 * Комментарий к задаче в трекере от имени вошедшего пользователя. В ответе — свежая лента задачи
 * (история и комментарии): кэш ленты обновляется тут же, панель задачи не ждёт синхронизации.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ issueKey: string }> | { issueKey: string } }
) {
  try {
    const route = await resolveTenantIssueRoute(request, params);
    if ('response' in route) {
      return route.response;
    }
    const { issueKey, organizationId } = route;

    const validation = validateRequest(AddIssueCommentSchema, await request.json());
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: formatValidationError(validation.error) },
        { status: 400 }
      );
    }

    const issueTracker = await getIssueTrackerProviderClientFromRequest(request);
    const unsupported = rejectUnsupportedIssueTrackerCapability(
      issueTracker.providerKind,
      'supportsIssueComments',
      'addIssueComment'
    );
    if (unsupported) {
      return unsupported;
    }

    await issueTracker.addIssueComment(issueKey, validation.data.text);
    const data = await issueTracker.getIssueChangelogWithComments(issueKey);
    await upsertIssueChangelogCacheRow(organizationId, issueKey, data);

    return NextResponse.json(data, { status: 201 });
  } catch (error) {
    return handleApiError(error, 'add issue comment', {
      forwardStatuses: TRACKER_UPSTREAM_FORWARD_STATUSES,
    });
  }
}
