import type { SprintRealtimeResource } from '@/lib/realtime/sprintRealtimeTypes';
import type { PlanPatchPositionPreview } from '@/lib/sprints/sprintPlanPatchPositionPreview';
import type { SprintPlanPatchOp } from '@/lib/sprints/sprintPlanPatchTypes';

import { runAsBoardActor } from '@/lib/boardHistory/boardEventActor';
import { applySprintPlanPatchOps, collectRealtimeResources } from '@/lib/sprints/sprintPlanPatchApply';
import { recordPlanPatchApply } from '@/lib/sprints/sprintPlanPatchApplyResult';
import { runPlanPatchTrackerSyncs } from '@/lib/sprints/sprintPlanPatchTrackerSync';

import {
  deletePlanPatchPositionPreviews,
  listPlanPatchPositionPreviews,
  peekPlanPatchPositionPreviewProposal,
} from './sprintPlanPatchPositionPreviewRepository';

/** Превью на доске → операция, которую для него выполнил бы `apply_plan_patch`. */
function planPatchOpFromPreview(preview: PlanPatchPositionPreview): SprintPlanPatchOp {
  if (preview.remove) {
    return {
      ...(preview.moveToSprintId !== undefined ? { moveToSprintId: preview.moveToSprintId } : {}),
      op: 'deletePosition',
      taskId: preview.taskId,
    };
  }
  return {
    assigneeId: preview.assigneeId,
    duration: preview.duration,
    op: 'upsertPosition',
    ...(preview.segments !== undefined ? { segments: preview.segments } : {}),
    startDay: preview.startDay,
    startPart: preview.startPart,
    ...(preview.syncToTracker ? { syncToTracker: true } : {}),
    taskId: preview.taskId,
  };
}

/**
 * Человек принял карточки черновика на доске. Запись и синк в трекер идут тем же путём,
 * что `apply_plan_patch`: план карточки = новое место, сроки и спринт задачи уходят в трекер,
 * `moveToSprintId` переносит задачу. Операции независимы: сбой одной не откатывает остальные,
 * её превью остаётся на доске.
 */
export async function approvePlanPatchPositionPreviews(input: {
  organizationId: string;
  ownerId: string;
  sprintId: number;
  taskId?: string;
}): Promise<{ count: number; resources: SprintRealtimeResource[] }> {
  const { organizationId, ownerId, sprintId } = input;
  const previews = await listPlanPatchPositionPreviews(input);
  const selected = input.taskId
    ? previews.filter((preview) => preview.taskId === input.taskId)
    : previews;
  if (selected.length === 0) {
    return { count: 0, resources: [] };
  }
  const proposal = await peekPlanPatchPositionPreviewProposal(input);
  const ops = selected.map(planPatchOpFromPreview);
  // В журнале доски — правка человека через агента (стрелки уходят вместе с перенесённой задачей).
  const actor = { actorId: ownerId, channel: 'agent' as const, clientBrand: selected[0]?.clientBrand };
  const { applied, trackerSyncs } = await runAsBoardActor(actor, (tx) =>
    applySprintPlanPatchOps({ actorUserId: ownerId, onError: 'continue', ops, organizationId, sprintId, tx })
  );
  const accepted = applied.filter((row) => row.ok);
  if (accepted.length === 0) {
    throw new Error(applied[0]?.error ?? 'plan patch preview was not applied');
  }
  for (const row of accepted) {
    await deletePlanPatchPositionPreviews({
      organizationId,
      ownerId,
      sprintId,
      taskId: selected[row.index]!.taskId,
    });
  }
  await runPlanPatchTrackerSyncs({ applied, ops, organizationId, sprintId, trackerSyncs });
  // Агента при принятии нет: результат по операциям он прочтёт в get_sprint_context.lastApply.
  await recordPlanPatchApply({
    applied,
    ops,
    organizationId,
    ownerId,
    proposalId: proposal?.proposalId ?? 'unknown',
    sprintId,
    via: 'board',
  });
  return {
    count: accepted.length,
    resources: collectRealtimeResources(accepted.map((row) => ops[row.index]!)),
  };
}

export function rejectPlanPatchPositionPreviews(input: {
  organizationId: string;
  ownerId: string;
  sprintId: number;
  taskId?: string;
}): Promise<number> {
  return deletePlanPatchPositionPreviews(input);
}
