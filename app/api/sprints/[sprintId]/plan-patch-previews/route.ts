import type { SprintRealtimeResource } from '@/lib/realtime/sprintRealtimeTypes';

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

import { notifySprintRealtime } from '@/lib/realtime/notifySprintRealtime';
import { normalizePlanPatchPositionPreview } from '@/lib/sprints/sprintPlanPatchPositionPreview';
import { updatePlanPatchPositionPreviewGeometry } from '@/lib/sprints/sprintPlanPatchPositionPreviewRepository';
import {
  approvePlanPatchPositionPreviews,
  rejectPlanPatchPositionPreviews,
} from '@/lib/sprints/sprintPlanPatchPreviewActions';
import { requireSprintRouteContext } from '@/lib/sprints/sprintRouteContext';

const BodySchema = z.object({
  taskId: z.string().trim().min(1).max(255).optional(),
});

const MoveBodySchema = z.object({
  assigneeId: z.string().trim().min(1).max(255),
  changes: z.array(z.enum(['duration', 'schedule', 'segments'])),
  duration: z.number().int().positive(),
  segments: z
    .array(
      z.object({
        duration: z.number().int().positive(),
        startDay: z.number().int().min(0),
        startPart: z.number().int().min(0),
      })
    )
    .optional(),
  startDay: z.number().int().min(0),
  startPart: z.number().int().min(0),
  taskId: z.string().trim().min(1).max(255),
});

function readTaskId(request: NextRequest): string | undefined {
  const taskId = request.nextUrl.searchParams.get('taskId')?.trim();
  return taskId ? taskId : undefined;
}

interface OwnerDraftScope {
  organizationId: string;
  ownerId: string;
  sprintId: number;
}

interface RouteContext {
  params: Promise<{ sprintId: string }> | { sprintId: string };
}

/**
 * Обвязка трёх методов: контекст спринта и владелец драфта (драфты приватны — превью читает
 * и меняет только пользователь запроса); сбой — 500 с текстом `failure`.
 */
async function withOwnerDraft(
  request: NextRequest,
  route: RouteContext,
  failure: string,
  handle: (draft: OwnerDraftScope) => Promise<NextResponse>
): Promise<NextResponse> {
  try {
    const tenantResult = await requireSprintRouteContext(request, route.params);
    if (!('ctx' in tenantResult)) {
      return tenantResult.response;
    }
    const { ctx, sprintId } = tenantResult;
    return await handle({ organizationId: ctx.organizationId, ownerId: ctx.userId, sprintId });
  } catch (error) {
    console.error(`${failure}:`, error);
    return NextResponse.json({ error: failure }, { status: 500 });
  }
}

/** Ответ на решение по превью: 404, если по задаче ничего не нашлось, иначе вкладки перечитывают доску. */
function previewDecisionResponse(input: {
  count: number;
  draft: OwnerDraftScope;
  notFound: boolean;
  request: NextRequest;
  resources?: readonly SprintRealtimeResource[];
}): NextResponse {
  if (input.notFound) {
    return NextResponse.json({ error: 'Preview not found' }, { status: 404 });
  }
  notifySprintRealtime(input.request, input.draft.organizationId, input.draft.sprintId, [
    ...new Set<SprintRealtimeResource>(['positions', ...(input.resources ?? [])]),
  ]);
  return NextResponse.json({ count: input.count, ok: true });
}

export function POST(request: NextRequest, route: RouteContext) {
  return withOwnerDraft(request, route, 'Failed to approve plan patch previews', async (draft) => {
    const parsed = BodySchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid task ID' }, { status: 400 });
    }
    const { taskId } = parsed.data;
    const { count, resources } = await approvePlanPatchPositionPreviews({ ...draft, taskId });
    // Перенос в другой спринт снимает и стрелки задачи — тогда вкладки перечитывают связи.
    return previewDecisionResponse({ count, draft, notFound: Boolean(taskId) && count === 0, request, resources });
  });
}

export function DELETE(request: NextRequest, route: RouteContext) {
  return withOwnerDraft(request, route, 'Failed to reject plan patch previews', async (draft) => {
    const taskId = readTaskId(request);
    const count = await rejectPlanPatchPositionPreviews({ ...draft, taskId });
    return previewDecisionResponse({ count, draft, notFound: Boolean(taskId) && count === 0, request });
  });
}

export function PATCH(request: NextRequest, route: RouteContext) {
  return withOwnerDraft(request, route, 'Failed to move plan patch preview', async (draft) => {
    const parsed = MoveBodySchema.safeParse(await request.json().catch(() => ({})));
    const preview = parsed.success ? normalizePlanPatchPositionPreview({ ...parsed.data, remove: false }) : null;
    if (!preview) {
      return NextResponse.json({ error: 'Invalid preview' }, { status: 400 });
    }
    const count = await updatePlanPatchPositionPreviewGeometry({ ...draft, preview });
    return previewDecisionResponse({ count, draft, notFound: count === 0, request });
  });
}
