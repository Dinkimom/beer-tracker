import type { PlanPatchPositionPreview } from './sprintPlanPatchPositionPreview';

import { describe, expect, it } from 'vitest';

import { agentApproveAllNeedsConfirm, summarizeAgentProposal } from './sprintAgentProposalSummary';

const card = (taskId: string, extra: Partial<PlanPatchPositionPreview> = {}): PlanPatchPositionPreview => ({
  assigneeId: 'a',
  changes: ['schedule'],
  duration: 3,
  remove: false,
  startDay: 0,
  startPart: 0,
  taskId,
  ...extra,
});

describe('summarizeAgentProposal', () => {
  it('counts cards, notes, goals, moves to another sprint and tasks from the backlog', () => {
    const summary = summarizeAgentProposal({
      goals: 1,
      notes: 2,
      positions: [card('A'), card('B', { moveToSprintId: 9, remove: true }), card('C', { changes: [], syncToTracker: true })],
    });
    expect(summary).toEqual({ cards: 3, fromBacklog: 1, goals: 1, moves: 1, notes: 2, total: 6 });
  });

  it('does not count a plain removal as a move', () => {
    expect(summarizeAgentProposal({ goals: 0, notes: 0, positions: [card('A', { remove: true })] }).moves).toBe(0);
  });
});

describe('agentApproveAllNeedsConfirm', () => {
  it('skips the question for a couple of ordinary changes', () => {
    expect(agentApproveAllNeedsConfirm(summarizeAgentProposal({ goals: 1, notes: 0, positions: [card('A')] }))).toBe(false);
  });

  it('asks from six changes or when the sprint changes in the tracker', () => {
    const many = summarizeAgentProposal({ goals: 2, notes: 2, positions: [card('A'), card('B')] });
    expect(agentApproveAllNeedsConfirm(many)).toBe(true);
    const move = summarizeAgentProposal({ goals: 0, notes: 0, positions: [card('A', { moveToSprintId: 9, remove: true })] });
    expect(agentApproveAllNeedsConfirm(move)).toBe(true);
    const backlog = summarizeAgentProposal({ goals: 0, notes: 0, positions: [card('A', { syncToTracker: true })] });
    expect(agentApproveAllNeedsConfirm(backlog)).toBe(true);
  });
});
