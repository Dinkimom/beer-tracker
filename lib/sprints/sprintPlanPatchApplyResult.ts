import type { SprintPlanPatchApplyOpResult, SprintPlanPatchOp } from '@/lib/sprints/sprintPlanPatchTypes';

import {
  loadPlanPatchApplyResult,
  savePlanPatchApplyResult,
  type PlanPatchApplyResultRow,
} from './sprintPlanPatchApplyResultRepository';

/**
 * Чем закончилось применение черновика: агент видит это в `get_sprint_context.lastApply`.
 * Черновик принимает человек на доске, агент при этом не присутствует — без записи он узнаёт
 * об отказе трекера только по расхождению доски и трекера.
 */

/** agent — `apply_plan_patch`; board — человек принял карточки черновика в планере. */
type PlanPatchApplyVia = 'agent' | 'board';

interface PlanPatchApplyItem {
  /** Операция не записана на доску. */
  error?: string;
  ok: boolean;
  op: SprintPlanPatchOp['op'];
  /** Задача, заметка, цель или связь операции. */
  target?: string;
  /** Доска изменена, но трекер отказал (спринт, исполнитель, сроки). */
  trackerErrors?: string[];
}

export interface SprintContextLastApply {
  /** Операций записано на доску. */
  applied: number;
  appliedAt: string;
  /** Операции с ошибкой записи или отказом трекера; поля нет — всё прошло чисто. */
  problems?: Array<Omit<PlanPatchApplyItem, 'ok'>>;
  proposalId: string;
  via: PlanPatchApplyVia;
}

function opTarget(op: SprintPlanPatchOp | undefined): string | undefined {
  if (!op) return undefined;
  if ('taskId' in op) return op.taskId;
  if ('commentId' in op) return op.commentId;
  if ('linkId' in op) return op.linkId;
  return 'id' in op ? op.id : undefined;
}

export function buildPlanPatchApplyItems(
  applied: readonly SprintPlanPatchApplyOpResult[],
  ops: readonly SprintPlanPatchOp[]
): PlanPatchApplyItem[] {
  return applied.map((row) => {
    const target = opTarget(ops[row.index]);
    return {
      ...(row.error ? { error: row.error } : {}),
      ok: row.ok,
      op: row.op,
      ...(target ? { target } : {}),
      ...(row.trackerErrors?.length ? { trackerErrors: row.trackerErrors } : {}),
    };
  });
}

export function lastApplyView(record: PlanPatchApplyResultRow): SprintContextLastApply {
  const items = record.items as PlanPatchApplyItem[];
  const problems = items
    .filter((item) => !item.ok || (item.trackerErrors?.length ?? 0) > 0)
    .map(({ ok: _ok, ...problem }) => problem);
  return {
    applied: items.filter((item) => item.ok).length,
    appliedAt: record.appliedAt,
    ...(problems.length > 0 ? { problems } : {}),
    proposalId: record.proposalId,
    via: record.via === 'agent' ? 'agent' : 'board',
  };
}

/** Запись результата; сбой записи применение не валит. */
export async function recordPlanPatchApply(input: {
  applied: readonly SprintPlanPatchApplyOpResult[];
  ops: readonly SprintPlanPatchOp[];
  organizationId: string;
  ownerId: string;
  proposalId: string;
  sprintId: number;
  via: PlanPatchApplyVia;
}): Promise<void> {
  try {
    await savePlanPatchApplyResult({
      items: buildPlanPatchApplyItems(input.applied, input.ops),
      organizationId: input.organizationId,
      ownerId: input.ownerId,
      proposalId: input.proposalId,
      sprintId: input.sprintId,
      via: input.via,
    });
  } catch (error) {
    console.warn('[sprint-plan-patch] record apply result:', error);
  }
}

export async function loadSprintContextLastApply(input: {
  organizationId: string;
  ownerId: string;
  sprintId: number;
}): Promise<SprintContextLastApply | null> {
  const record = await loadPlanPatchApplyResult(input);
  return record ? lastApplyView(record) : null;
}
