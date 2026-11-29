import { type NextRequest, NextResponse } from 'next/server';

import { requireTenantContext } from '@/lib/api-tenant';
import { resolveParams } from '@/lib/nextjs-utils';
import { IssueKeyParamSchema } from '@/lib/validation';

type IssueRouteParams = Record<string, string> & { issueKey: string };

/**
 * Начало роутов `/api/issues/[issueKey]/…`: `issueKey` по `IssueKeyParamSchema` и непустые
 * сегменты из `required` (`itemId`, `linkId`), иначе 400. Tenant роут проверяет сам: часть роутов —
 * прокси трекера по токену пользователя.
 */
export async function resolveIssueRouteParams<T extends IssueRouteParams>(
  params: Promise<T> | T,
  required: ReadonlyArray<Exclude<string & keyof T, 'issueKey'>> = []
): Promise<{ issueKey: string; params: T } | { response: NextResponse }> {
  const resolved = await resolveParams(params);
  const issueKeyValid = IssueKeyParamSchema.safeParse({ issueKey: resolved.issueKey }).success;
  if (!issueKeyValid || required.some((name) => !resolved[name])) {
    const names = ['issueKey', ...required];
    const error = names.length > 1 ? `${names.join(' and ')} are required` : 'issueKey is required';
    return { response: NextResponse.json({ error }, { status: 400 }) };
  }
  return { issueKey: resolved.issueKey, params: resolved };
}

/** Начало роута задачи с данными организации: сначала доступ к организации, затем ключ задачи. */
export async function resolveTenantIssueRoute(
  request: NextRequest,
  params: IssueRouteParams | Promise<IssueRouteParams>
): Promise<{ issueKey: string; organizationId: string } | { response: NextResponse }> {
  const tenantResult = await requireTenantContext(request);
  if (!('ctx' in tenantResult)) {
    return { response: tenantResult.response };
  }
  const issueRoute = await resolveIssueRouteParams(params);
  if ('response' in issueRoute) {
    return issueRoute;
  }
  return { issueKey: issueRoute.issueKey, organizationId: tenantResult.ctx.organizationId };
}
