import type { SprintPlanPatchOp, SprintPlanPatchProposeResult } from '@/lib/sprints/sprintPlanPatchTypes';

/**
 * Ответ `propose_plan_patch` агенту. Полный результат пересказывает сами операции (ops, summary,
 * два расписания, positionChanges) — на большом черновике это десятки тысяч знаков, которые
 * агент только что прислал сам. Компактный вид оставляет то, чего агент не знает: токен,
 * предупреждения, загрузку после черновика и операции, которые сервер поправил.
 */

type PlanPatchProposeDetail = 'compact' | 'full';

type OpCounts = Partial<Record<SprintPlanPatchOp['op'], number>>;

function countOps(ops: readonly SprintPlanPatchOp[]): OpCounts {
  const counts: OpCounts = {};
  for (const op of ops) {
    counts[op.op] = (counts[op.op] ?? 0) + 1;
  }
  return counts;
}

function reviewHint(result: SprintPlanPatchProposeResult, detail: PlanPatchProposeDetail): string {
  const opsSource =
    detail === 'full'
      ? 'the ops of this result'
      : 'the ops you sent (with each adjustedOps[].op put at its index, when adjustedOps is present)';
  const reviewed =
    detail === 'full'
      ? 'summary/scheduleBefore→schedule/positionChanges/capacityPreview'
      : 'warnings and capacityPreview (pass detail="full" for summary, schedules and positionChanges)';
  const apply = `call apply_plan_patch with ${opsSource} + applyToken and confirm=true`;
  return result.persistNotes
    ? `The draft is on the planner as translucent cards and notes: the person accepts it there, or ${apply}. Review ${reviewed}.`
    : `Review ${reviewed} (no draft written). To write, ${apply}.`;
}

function withHint<T extends object>(view: T, result: SprintPlanPatchProposeResult, detail: PlanPatchProposeDetail) {
  const hint = [...(result.hints ?? []), reviewHint(result, detail)].join(' ');
  return { ...view, hint };
}

/** Поля полного ответа, которые пересказывают присланные операции. */
const RETOLD_KEYS: ReadonlySet<string> = new Set([
  'contentChanges',
  'ops',
  'positionChanges',
  'schedule',
  'scheduleBefore',
  'summary',
]);

export function planPatchProposeResponse(result: SprintPlanPatchProposeResult, detail: PlanPatchProposeDetail) {
  if (detail === 'full') {
    return withHint(result, result, detail);
  }
  const kept = Object.fromEntries(Object.entries(result).filter(([key]) => !RETOLD_KEYS.has(key)));
  return withHint({ ...kept, opCounts: countOps(result.ops) }, result, detail);
}
