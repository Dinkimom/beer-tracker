import type { PlanPatchPositionPreview } from '@/lib/sprints/sprintPlanPatchPositionPreview';

/** Сколько правок агента решает «Принять всё» / «Отклонить всё» и что из них уходит в трекер. */
export interface AgentProposalSummary {
  cards: number;
  /** Задачи из бэклога: принятие добавит их в спринт трекера. */
  fromBacklog: number;
  goals: number;
  /** Задачи, которые принятие перенесёт в другой спринт трекера. */
  moves: number;
  notes: number;
  total: number;
}

/** От скольких правок «Принять всё» спрашивает подтверждение, даже если в трекер не пишет ничего необычного. */
const CONFIRM_FROM_TOTAL = 6;

export function summarizeAgentProposal(input: {
  goals: number;
  notes: number;
  positions: Iterable<PlanPatchPositionPreview>;
}): AgentProposalSummary {
  let cards = 0;
  let fromBacklog = 0;
  let moves = 0;
  for (const preview of input.positions) {
    cards++;
    if (preview.remove && preview.moveToSprintId !== undefined) moves++;
    if (preview.syncToTracker) fromBacklog++;
  }
  return { cards, fromBacklog, goals: input.goals, moves, notes: input.notes, total: cards + input.goals + input.notes };
}

/**
 * «Принять всё» спрашивает подтверждение со сводкой, когда правок много или принятие меняет состав
 * спринта в трекере (перенос в другой спринт, задача из бэклога). Одна-две правки — без вопроса.
 */
export function agentApproveAllNeedsConfirm(summary: AgentProposalSummary): boolean {
  return summary.total >= CONFIRM_FROM_TOTAL || summary.moves > 0 || summary.fromBacklog > 0;
}
