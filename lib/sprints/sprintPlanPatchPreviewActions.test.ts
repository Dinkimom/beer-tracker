import type { PlanPatchPositionPreview } from './sprintPlanPatchPositionPreview';
import type { BeerTrackerTransactionQuery } from '@/lib/db';

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { runAsBoardActor } from '@/lib/boardHistory/boardEventActor';
import { deleteTaskLinksForTask } from '@/lib/sprints/taskLinksRepository';
import {
  deleteTaskPosition,
  replaceTaskPositionSegments,
  upsertTaskPositionRecord,
} from '@/lib/sprints/taskPositionsRepository';

import { recordPlanPatchApply } from './sprintPlanPatchApplyResult';
import {
  deletePlanPatchPositionPreviews,
  listPlanPatchPositionPreviews,
  peekPlanPatchPositionPreviewProposal,
} from './sprintPlanPatchPositionPreviewRepository';
import { approvePlanPatchPositionPreviews, rejectPlanPatchPositionPreviews } from './sprintPlanPatchPreviewActions';
import { runPlanPatchTrackerSyncs } from './sprintPlanPatchTrackerSync';

vi.mock('@/lib/boardHistory/boardEventActor', () => ({ runAsBoardActor: vi.fn() }));
vi.mock('@/lib/sprintGoals', () => ({}));
vi.mock('@/lib/sprints/sprintCommentsRepository', () => ({}));
vi.mock('@/lib/sprints/featureLanesRepository', () => ({}));
vi.mock('@/lib/sprints/taskLinksRepository', () => ({ deleteTaskLinksForTask: vi.fn() }));
vi.mock('@/lib/sprints/taskPositionsRepository', () => ({
  deleteTaskPosition: vi.fn(),
  replaceTaskPositionSegments: vi.fn(),
  upsertTaskPositionRecord: vi.fn(),
}));
vi.mock('@/lib/sprints/sprintPlanPatchTrackerSync', () => ({ runPlanPatchTrackerSyncs: vi.fn() }));
vi.mock('./sprintPlanPatchApplyResult', () => ({ recordPlanPatchApply: vi.fn() }));
vi.mock('./sprintPlanPatchPositionPreviewRepository', () => ({
  deletePlanPatchPositionPreviews: vi.fn(),
  listPlanPatchPositionPreviews: vi.fn(),
  peekPlanPatchPositionPreviewProposal: vi.fn(),
}));

const list = vi.mocked(listPlanPatchPositionPreviews);
const remove = vi.mocked(deletePlanPatchPositionPreviews);
const upsert = vi.mocked(upsertTaskPositionRecord);
const dropPosition = vi.mocked(deleteTaskPosition);
const dropLinks = vi.mocked(deleteTaskLinksForTask);
const replaceSegments = vi.mocked(replaceTaskPositionSegments);
const trackerSyncs = vi.mocked(runPlanPatchTrackerSyncs);
const asActor = vi.mocked(runAsBoardActor);
const record = vi.mocked(recordPlanPatchApply);
const peek = vi.mocked(peekPlanPatchPositionPreviewProposal);

const move: PlanPatchPositionPreview = {
  assigneeId: 'dev-1',
  changes: ['schedule'],
  duration: 2,
  remove: false,
  startDay: 3,
  startPart: 0,
  taskId: 'RND-1',
};

const scope = { organizationId: 'org', ownerId: 'user-1', sprintId: 1221 };
const tx = vi.fn(() => Promise.resolve({ rowCount: 0, rows: [] })) as unknown as BeerTrackerTransactionQuery;

describe('plan patch preview actions', () => {
  beforeEach(() => {
    for (const mock of [list, remove, upsert, dropPosition, dropLinks, replaceSegments, trackerSyncs, asActor, record]) {
      mock.mockReset();
    }
    peek.mockResolvedValue({ count: 1, proposalId: 'p-1' });
    asActor.mockImplementation((_actor, fn) => fn(tx));
    remove.mockResolvedValue(1);
    upsert.mockResolvedValue({ rows: [] });
    replaceSegments.mockResolvedValue(undefined);
  });

  it('writes one placement as the new plan and drops that preview', async () => {
    list.mockResolvedValue([move, { ...move, taskId: 'RND-9' }]);
    await expect(approvePlanPatchPositionPreviews({ ...scope, taskId: 'RND-1' })).resolves.toEqual({
      count: 1,
      resources: ['positions'],
    });
    // План карточки = новое место: по нему же сроки уходят в трекер, как при переносе человеком.
    expect(upsert).toHaveBeenCalledTimes(1);
    expect(upsert.mock.calls[0]?.[0]).toMatchObject({
      plannedDuration: 2,
      plannedStartDay: 3,
      plannedStartPart: 0,
      startDay: 3,
      taskId: 'RND-1',
    });
    // Драфты приватны: читаем и снимаем только превью владельца.
    expect(list).toHaveBeenCalledWith(expect.objectContaining({ ownerId: 'user-1' }));
    expect(remove).toHaveBeenCalledWith({ ...scope, taskId: 'RND-1' });
    expect(asActor.mock.calls[0]?.[0]).toMatchObject({ actorId: 'user-1', channel: 'agent' });
  });

  it('runs the same tracker sync as apply_plan_patch', async () => {
    list.mockResolvedValue([{ ...move, syncToTracker: true }]);
    await approvePlanPatchPositionPreviews(scope);
    expect(trackerSyncs).toHaveBeenCalledWith({
      applied: [{ detail: 'position RND-1', index: 0, ok: true, op: 'upsertPosition' }],
      ops: [expect.objectContaining({ op: 'upsertPosition', syncToTracker: true, taskId: 'RND-1' })],
      organizationId: 'org',
      sprintId: 1221,
      trackerSyncs: [{ assigneeId: 'dev-1', index: 0, taskId: 'RND-1' }],
    });
  });

  it('deletes the board position for a removal preview', async () => {
    list.mockResolvedValue([{ ...move, remove: true, taskId: 'RND-2' }]);
    await approvePlanPatchPositionPreviews(scope);
    expect(dropPosition).toHaveBeenCalledWith(expect.objectContaining({ taskId: 'RND-2' }), tx);
    expect(upsert).not.toHaveBeenCalled();
    expect(trackerSyncs.mock.calls[0]?.[0].trackerSyncs).toEqual([]);
  });

  it('moves the issue to the target sprint when the removal preview carries one', async () => {
    list.mockResolvedValue([{ ...move, moveToSprintId: 1222, remove: true, taskId: 'RND-3' }]);
    await expect(approvePlanPatchPositionPreviews(scope)).resolves.toEqual({
      count: 1,
      resources: ['positions', 'links'],
    });
    expect(dropLinks).toHaveBeenCalledWith(expect.objectContaining({ sprintId: 1221, taskId: 'RND-3' }), tx);
    expect(trackerSyncs.mock.calls[0]?.[0]).toMatchObject({
      ops: [{ moveToSprintId: 1222, op: 'deletePosition', taskId: 'RND-3' }],
      trackerSyncs: [{ index: 0, moveToSprintId: 1222, taskId: 'RND-3' }],
    });
  });

  it('records what happened to every accepted card for lastApply', async () => {
    list.mockResolvedValue([move, { ...move, taskId: 'RND-9' }]);
    upsert.mockRejectedValueOnce(new Error('db down'));
    await approvePlanPatchPositionPreviews(scope);
    expect(record).toHaveBeenCalledWith(
      expect.objectContaining({ ...scope, proposalId: 'p-1', via: 'board' })
    );
    expect(record.mock.calls[0]?.[0].applied).toMatchObject([
      { error: 'db down', index: 0, ok: false },
      { index: 1, ok: true },
    ]);
  });

  it('keeps the preview of a card that failed to save and accepts the rest', async () => {
    list.mockResolvedValue([move, { ...move, taskId: 'RND-9' }]);
    upsert.mockRejectedValueOnce(new Error('db down'));
    await expect(approvePlanPatchPositionPreviews(scope)).resolves.toMatchObject({ count: 1 });
    expect(remove).toHaveBeenCalledTimes(1);
    expect(remove).toHaveBeenCalledWith({ ...scope, taskId: 'RND-9' });
  });

  it('fails when nothing could be saved', async () => {
    list.mockResolvedValue([move]);
    upsert.mockRejectedValueOnce(new Error('db down'));
    await expect(approvePlanPatchPositionPreviews(scope)).rejects.toThrow('db down');
    expect(remove).not.toHaveBeenCalled();
    expect(trackerSyncs).not.toHaveBeenCalled();
  });

  it('rejects without writing a position', async () => {
    await expect(rejectPlanPatchPositionPreviews({ ...scope, taskId: 'RND-1' })).resolves.toBe(1);
    expect(upsert).not.toHaveBeenCalled();
    expect(list).not.toHaveBeenCalled();
  });

  it('writes segments when the preview carries a split', async () => {
    const segments = [
      { duration: 1, startDay: 3, startPart: 0 },
      { duration: 1, startDay: 4, startPart: 0 },
    ];
    list.mockResolvedValue([{ ...move, segments }]);
    await approvePlanPatchPositionPreviews({ ...scope, taskId: 'RND-1' });
    expect(replaceSegments).toHaveBeenCalledWith(expect.objectContaining({ segments, taskId: 'RND-1' }), tx);
  });
});
