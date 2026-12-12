import type { SprintPlanPatchApplyOpResult, SprintPlanPatchOp } from './sprintPlanPatchTypes';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildPlanPatchApplyItems,
  lastApplyView,
  loadSprintContextLastApply,
  recordPlanPatchApply,
} from './sprintPlanPatchApplyResult';
import { loadPlanPatchApplyResult, savePlanPatchApplyResult } from './sprintPlanPatchApplyResultRepository';

vi.mock('./sprintPlanPatchApplyResultRepository', () => ({
  loadPlanPatchApplyResult: vi.fn(),
  savePlanPatchApplyResult: vi.fn(),
}));

const save = vi.mocked(savePlanPatchApplyResult);
const load = vi.mocked(loadPlanPatchApplyResult);

const ops: SprintPlanPatchOp[] = [
  { assigneeId: 'staff:a', duration: 2, op: 'upsertPosition', startDay: 0, startPart: 0, taskId: 'RND-1' },
  { moveToSprintId: 8, op: 'deletePosition', taskId: 'RND-2' },
  { commentId: 'note-1', op: 'deleteNote' },
  { id: 'goal-1', op: 'updateGoal', text: 'Цель' },
];
const applied: SprintPlanPatchApplyOpResult[] = [
  { detail: 'position RND-1; tracker sync: dates', index: 0, ok: true, op: 'upsertPosition' },
  {
    detail: 'position RND-2 → sprint 8; tracker_sync_failed: RND-2: 403',
    index: 1,
    ok: true,
    op: 'deletePosition',
    trackerErrors: ['tracker_sync_failed: RND-2: 403'],
  },
  { error: 'note note-1 not found', index: 2, ok: false, op: 'deleteNote' },
  { detail: 'goal goal-1', index: 3, ok: true, op: 'updateGoal' },
];
const scope = { organizationId: 'org', ownerId: 'user-1', sprintId: 7 };

describe('plan patch apply result', () => {
  beforeEach(() => {
    save.mockReset();
    load.mockReset();
  });

  it('keeps one item per op with its target and what went wrong', () => {
    expect(buildPlanPatchApplyItems(applied, ops)).toEqual([
      { ok: true, op: 'upsertPosition', target: 'RND-1' },
      { ok: true, op: 'deletePosition', target: 'RND-2', trackerErrors: ['tracker_sync_failed: RND-2: 403'] },
      { error: 'note note-1 not found', ok: false, op: 'deleteNote', target: 'note-1' },
      { ok: true, op: 'updateGoal', target: 'goal-1' },
    ]);
  });

  it('shows the agent only the ops that failed or that the tracker refused', () => {
    const view = lastApplyView({
      appliedAt: '2026-12-12T10:00:00.000Z',
      items: buildPlanPatchApplyItems(applied, ops),
      proposalId: 'p-1',
      via: 'board',
    });
    expect(view).toEqual({
      applied: 3,
      appliedAt: '2026-12-12T10:00:00.000Z',
      problems: [
        { op: 'deletePosition', target: 'RND-2', trackerErrors: ['tracker_sync_failed: RND-2: 403'] },
        { error: 'note note-1 not found', op: 'deleteNote', target: 'note-1' },
      ],
      proposalId: 'p-1',
      via: 'board',
    });
  });

  it('leaves problems out when everything landed', () => {
    const view = lastApplyView({
      appliedAt: '2026-12-12T10:00:00.000Z',
      items: buildPlanPatchApplyItems(applied.slice(0, 1), ops),
      proposalId: 'p-1',
      via: 'agent',
    });
    expect(view).toEqual({ applied: 1, appliedAt: '2026-12-12T10:00:00.000Z', proposalId: 'p-1', via: 'agent' });
  });

  it('saves the result and does not fail the apply when saving breaks', async () => {
    save.mockRejectedValueOnce(new Error('db down'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    await expect(
      recordPlanPatchApply({ ...scope, applied, ops, proposalId: 'p-1', via: 'board' })
    ).resolves.toBeUndefined();
    expect(save).toHaveBeenCalledWith(
      expect.objectContaining({ ...scope, proposalId: 'p-1', via: 'board' })
    );
    expect(save.mock.calls[0]?.[0].items).toHaveLength(4);
    warn.mockRestore();
  });

  it('returns null when the owner has applied nothing in the sprint', async () => {
    load.mockResolvedValue(null);
    await expect(loadSprintContextLastApply(scope)).resolves.toBeNull();
  });
});
