import { NextRequest, NextResponse } from 'next/server';

import { handleApiError } from '@/lib/api-error-handler';
import { resolveTenantIssueRoute } from '@/lib/issues/issueRouteParams';
import { getIssueTrackerProviderClientFromRequest } from '@/lib/issueTrackerProvider/clientFactory';
import {
  fetchIssueChangelogCacheMap,
  upsertIssueChangelogCacheRow,
} from '@/lib/snapshots';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ issueKey: string }> | { issueKey: string } }
) {
  try {
    const route = await resolveTenantIssueRoute(request, params);
    if ('response' in route) {
      return route.response;
    }
    const { issueKey, organizationId } = route;

    const refresh = request.nextUrl.searchParams.get('refresh') === '1';
    const cacheMap = await fetchIssueChangelogCacheMap(organizationId, [
      issueKey,
    ]);

    if (!refresh && cacheMap.has(issueKey)) {
      return NextResponse.json(cacheMap.get(issueKey)!);
    }

    const issueTracker = await getIssueTrackerProviderClientFromRequest(request);
    const data = await issueTracker.getIssueChangelogWithComments(issueKey);
    await upsertIssueChangelogCacheRow(organizationId, issueKey, data);

    return NextResponse.json(data);
  } catch (error) {
    return handleApiError(error, 'fetch issue changelog');
  }
}
