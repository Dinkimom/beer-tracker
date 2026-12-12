import type { SprintPlanPatchOp, SprintPlanPatchProposeResult } from './sprintPlanPatchTypes';

import { describe, expect, it } from 'vitest';

import { planPatchProposeResponse } from './sprintPlanPatchProposeView';

const ops: SprintPlanPatchOp[] = [
  { assigneeId: 'staff:a', duration: 2, op: 'upsertPosition', startDay: 0, startPart: 0, taskId: 'RND-1' },
  { assigneeId: 'staff:a', duration: 1, op: 'upsertPosition', startDay: 1, startPart: 0, taskId: 'RND-2' },
  { moveToSprintId: 8, op: 'deletePosition', taskId: 'RND-3' },
  { assigneeId: 'staff:a', day: 0, height: 2, op: 'createNote', part: 0, text: 'Заметка' },
];

const result: SprintPlanPatchProposeResult = {
  adjustedOps: [{ index: 3, op: ops[3]! }],
  applyToken: 'pp1.token.sig',
  boardVersion: 'v1',
  capacityPreview: { summary: 'Аня 80%' },
  expiresAt: '2026-12-12T10:30:00.000Z',
  hints: ['issue_not_in_sprint (RND-2): re-propose with syncToTracker.'],
  ops,
  persistNotes: true,
  positionChanges: [],
  proposalId: 'p-1',
  schedule: ['RND-1 …'],
  scheduleBefore: ['RND-1 …'],
  sprintId: 7,
  summary: ['upsertPosition RND-1'],
  warnings: ['issue_not_in_sprint: RND-2'],
};

describe('planPatchProposeResponse', () => {
  it('keeps the token, warnings and load and drops the retelling of the ops', () => {
    const view = planPatchProposeResponse(result, 'compact');
    expect(view).toMatchObject({
      adjustedOps: [{ index: 3 }],
      applyToken: 'pp1.token.sig',
      boardVersion: 'v1',
      capacityPreview: { summary: 'Аня 80%' },
      opCounts: { createNote: 1, deletePosition: 1, upsertPosition: 2 },
      proposalId: 'p-1',
      warnings: ['issue_not_in_sprint: RND-2'],
    });
    for (const key of ['ops', 'summary', 'schedule', 'scheduleBefore', 'positionChanges', 'contentChanges']) {
      expect(view).not.toHaveProperty(key);
    }
    expect(view.hint).toContain('issue_not_in_sprint (RND-2)');
    expect(view.hint).toContain('the ops you sent');
  });

  it('returns everything for detail=full and points apply at the returned ops', () => {
    const view = planPatchProposeResponse(result, 'full');
    expect(view).toMatchObject({ ops, schedule: ['RND-1 …'], summary: ['upsertPosition RND-1'] });
    expect(view.hint).toContain('the ops of this result');
  });

  it('says nothing was written for a dry run', () => {
    const view = planPatchProposeResponse({ ...result, hints: undefined, persistNotes: false }, 'compact');
    expect(view.hint).toMatch(/^Review .*no draft written/);
  });
});
