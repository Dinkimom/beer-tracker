import { describe, expect, it } from 'vitest';

import {
  buildPlanPatchPositionPreviews,
  joinPlanPatchChangeLabels,
  movePlanPatchPositionPreview,
  normalizePlanPatchPositionPreview,
  planPatchChangeChips,
  planPatchChangeTone,
  type PlanPatchPositionPreview,
  planPatchPreviewCaptionText,
  type PlanPatchPreviewSourcePosition,
} from './sprintPlanPatchPositionPreview';

const LABELS = {
  add: 'Agent',
  and: 'and',
  duration: 'Change duration',
  move: 'Move to another sprint',
  remove: 'Remove from sprint',
  schedule: 'Move dates',
  segments: 'Split into segments',
};

function placed(taskId: string, patch: Partial<PlanPatchPreviewSourcePosition> = {}): PlanPatchPreviewSourcePosition {
  return {
    assigneeId: 'dev-a',
    duration: 3,
    startDay: 1,
    startPart: 0,
    taskId,
    ...patch,
  };
}

describe('buildPlanPatchPositionPreviews', () => {
  it('draws a new placement when the task is not on the board', () => {
    expect(
      buildPlanPatchPositionPreviews({
        current: [],
        ops: [
          {
            assigneeId: 'dev-a',
            duration: 2,
            op: 'upsertPosition',
            startDay: 0,
            startPart: 1,
            taskId: 'T-1',
          },
        ],
      })
    ).toEqual([
      {
        assigneeId: 'dev-a',
        changes: [],
        duration: 2,
        remove: false,
        startDay: 0,
        startPart: 1,
        taskId: 'T-1',
      },
    ]);
  });

  it('keeps syncToTracker so approve adds the issue to the tracker sprint', () => {
    const previews = buildPlanPatchPositionPreviews({
      current: [placed('same')],
      ops: [
        {
          assigneeId: 'dev-a',
          duration: 2,
          op: 'upsertPosition',
          startDay: 0,
          startPart: 0,
          syncToTracker: true,
          taskId: 'T-1',
        },
        {
          assigneeId: 'dev-a',
          duration: 3,
          op: 'upsertPosition',
          startDay: 1,
          startPart: 0,
          syncToTracker: true,
          taskId: 'same',
        },
      ],
    });
    expect(previews.map((preview) => [preview.taskId, preview.syncToTracker])).toEqual([
      ['T-1', true],
      ['same', true],
    ]);
  });

  it('draws a new placement already split into segments', () => {
    const segments = [
      { duration: 1, startDay: 0, startPart: 0 },
      { duration: 1, startDay: 2, startPart: 1 },
    ];
    expect(
      buildPlanPatchPositionPreviews({
        current: [],
        ops: [
          {
            assigneeId: 'dev-a',
            duration: 2,
            op: 'upsertPosition',
            segments,
            startDay: 0,
            startPart: 0,
            syncToTracker: true,
            taskId: 'T-new',
          },
        ],
      })
    ).toEqual([
      {
        assigneeId: 'dev-a',
        changes: [],
        duration: 2,
        remove: false,
        segments,
        startDay: 0,
        startPart: 0,
        syncToTracker: true,
        taskId: 'T-new',
      },
    ]);
  });

  it('labels a date move and a duration change, and skips an identical upsert', () => {
    const current = [placed('move'), placed('grow'), placed('same')];
    const previews = buildPlanPatchPositionPreviews({
      current,
      ops: [
        {
          assigneeId: 'dev-b',
          duration: 3,
          op: 'upsertPosition',
          startDay: 2,
          startPart: 1,
          taskId: 'move',
        },
        {
          assigneeId: 'dev-a',
          duration: 5,
          op: 'upsertPosition',
          startDay: 1,
          startPart: 0,
          taskId: 'grow',
        },
        {
          assigneeId: 'dev-a',
          duration: 3,
          op: 'upsertPosition',
          startDay: 1,
          startPart: 0,
          taskId: 'same',
        },
      ],
    });
    expect(previews).toEqual([
      {
        assigneeId: 'dev-b',
        changes: ['schedule'],
        duration: 3,
        remove: false,
        startDay: 2,
        startPart: 1,
        taskId: 'move',
      },
      {
        assigneeId: 'dev-a',
        changes: ['duration'],
        duration: 5,
        remove: false,
        startDay: 1,
        startPart: 0,
        taskId: 'grow',
      },
    ]);
  });

  it('combines a move and a duration change and treats the last op as final', () => {
    const previews = buildPlanPatchPositionPreviews({
      current: [placed('T-1')],
      ops: [
        {
          assigneeId: 'dev-a',
          duration: 4,
          op: 'upsertPosition',
          startDay: 3,
          startPart: 0,
          taskId: 'T-1',
        },
        { op: 'deletePosition', taskId: 'T-1' },
      ],
    });
    expect(previews).toEqual([
      {
        assigneeId: 'dev-a',
        changes: [],
        duration: 3,
        remove: true,
        startDay: 1,
        startPart: 0,
        taskId: 'T-1',
      },
    ]);
  });

  it('keeps the target sprint on a removal that moves the issue', () => {
    const previews = buildPlanPatchPositionPreviews({
      current: [placed('T-1', { duration: 3, startDay: 1, startPart: 0 })],
      ops: [{ moveToSprintId: 8, op: 'deletePosition', taskId: 'T-1' }],
    });
    expect(previews).toMatchObject([{ moveToSprintId: 8, remove: true, taskId: 'T-1' }]);
    expect(normalizePlanPatchPositionPreview(previews[0])).toMatchObject({ moveToSprintId: 8, remove: true });
    // У переноса на новое место целевого спринта не бывает.
    expect(
      normalizePlanPatchPositionPreview({ ...previews[0], moveToSprintId: 8, remove: false })
    ).not.toHaveProperty('moveToSprintId');
  });

  it('skips a delete for a task that is not on the board', () => {
    expect(
      buildPlanPatchPositionPreviews({
        current: [],
        ops: [{ op: 'deletePosition', taskId: 'missing' }],
      })
    ).toEqual([]);
  });

  it('labels a segment split when envelope stays the same', () => {
    const previews = buildPlanPatchPositionPreviews({
      current: [placed('T-1', { duration: 4, startDay: 0, startPart: 0 })],
      ops: [
        {
          assigneeId: 'dev-a',
          duration: 3,
          op: 'upsertPosition',
          segments: [
            { duration: 2, startDay: 0, startPart: 0 },
            { duration: 1, startDay: 1, startPart: 1 },
          ],
          startDay: 0,
          startPart: 0,
          taskId: 'T-1',
        },
      ],
    });
    expect(previews).toEqual([
      {
        assigneeId: 'dev-a',
        changes: ['duration', 'segments'],
        duration: 3,
        remove: false,
        segments: [
          { duration: 2, startDay: 0, startPart: 0 },
          { duration: 1, startDay: 1, startPart: 1 },
        ],
        startDay: 0,
        startPart: 0,
        taskId: 'T-1',
      },
    ]);
  });

  it('labels clearing segments back to a continuous bar', () => {
    const previews = buildPlanPatchPositionPreviews({
      current: [
        placed('T-1', {
          duration: 3,
          segments: [
            { duration: 2, startDay: 0, startPart: 0 },
            { duration: 1, startDay: 1, startPart: 0 },
          ],
          startDay: 0,
          startPart: 0,
        }),
      ],
      ops: [
        {
          assigneeId: 'dev-a',
          duration: 3,
          op: 'upsertPosition',
          segments: [],
          startDay: 0,
          startPart: 0,
          taskId: 'T-1',
        },
      ],
    });
    expect(previews[0]?.changes).toEqual(['segments']);
    expect(previews[0]?.segments).toEqual([]);
  });
});

describe('planPatchPreviewCaptionText', () => {
  it('joins two changes with and', () => {
    expect(
      planPatchPreviewCaptionText({ changes: ['duration', 'schedule'], remove: false }, LABELS)
    ).toBe('Move dates and Change duration');
  });

  it('uses the removal and add labels', () => {
    expect(planPatchPreviewCaptionText({ changes: [], remove: true }, LABELS)).toBe('Remove from sprint');
    expect(planPatchPreviewCaptionText({ changes: [], remove: false }, LABELS)).toBe('Agent');
  });

  it('names a removal that moves the issue to another sprint', () => {
    expect(planPatchPreviewCaptionText({ changes: [], moveToSprintId: 8, remove: true }, LABELS)).toBe(
      'Move to another sprint'
    );
  });

  it('keeps the add label when a new placement already has segments', () => {
    expect(
      planPatchPreviewCaptionText(
        {
          changes: [],
          remove: false,
        },
        LABELS
      )
    ).toBe('Agent');
    expect(
      planPatchPreviewCaptionText({ changes: ['segments'], remove: false }, LABELS)
    ).toBe('Split into segments');
  });

  it('joins three labels with a comma and a final and', () => {
    expect(joinPlanPatchChangeLabels(['A', 'B', 'C'], 'and')).toBe('A, B and C');
  });
});

describe('normalizePlanPatchPositionPreview', () => {
  it('drops a payload without geometry', () => {
    expect(normalizePlanPatchPositionPreview({ taskId: 'T-1' })).toBeNull();
  });

  it('keeps known change kinds in display order', () => {
    expect(
      normalizePlanPatchPositionPreview({
        assigneeId: 'dev-a',
        changes: ['duration', 'nope', 'schedule', 'segments'],
        duration: 2,
        remove: false,
        segments: [{ duration: 1, startDay: 0, startPart: 0 }],
        startDay: 0,
        startPart: 0,
        taskId: 'T-1',
      })?.changes
    ).toEqual(['schedule', 'duration', 'segments']);
  });
});

describe('movePlanPatchPositionPreview', () => {
  const movePreview = {
    assigneeId: 'dev-b',
    changes: ['schedule' as const],
    clientBrand: 'claude' as const,
    duration: 3,
    remove: false,
    startDay: 4,
    startPart: 0,
    taskId: 'T-1',
  };

  it('recomputes changes against the board and keeps the client brand', () => {
    expect(
      movePlanPatchPositionPreview({
        current: placed('T-1'),
        next: { assigneeId: 'dev-a', duration: 3, startDay: 2, startPart: 1 },
        preview: movePreview,
      })
    ).toEqual({
      ...movePreview,
      assigneeId: 'dev-a',
      startDay: 2,
      startPart: 1,
    });
  });

  it('returns null when the card lands back on the current placement', () => {
    expect(
      movePlanPatchPositionPreview({
        current: placed('T-1'),
        next: { assigneeId: 'dev-a', duration: 3, startDay: 1, startPart: 0 },
        preview: movePreview,
      })
    ).toBeNull();
  });

  it('keeps a new placement with no changes and carries segments and tracker sync', () => {
    expect(
      movePlanPatchPositionPreview({
        current: undefined,
        next: {
          assigneeId: 'dev-a',
          duration: 2,
          segments: [{ duration: 2, startDay: 5, startPart: 0 }],
          startDay: 5,
          startPart: 0,
        },
        preview: {
          ...movePreview,
          changes: [],
          segments: [{ duration: 2, startDay: 3, startPart: 0 }],
          syncToTracker: true,
        },
      })
    ).toEqual({
      assigneeId: 'dev-a',
      changes: [],
      clientBrand: 'claude',
      duration: 2,
      remove: false,
      segments: [{ duration: 2, startDay: 5, startPart: 0 }],
      startDay: 5,
      startPart: 0,
      syncToTracker: true,
      taskId: 'T-1',
    });
  });
});

describe('planPatchChangeChips', () => {
  const current = { assignee: 'guido', duration: 6, startDay: 1, startPart: 0 };
  const base: PlanPatchPositionPreview = {
    assigneeId: 'guido',
    changes: [],
    duration: 6,
    remove: false,
    startDay: 1,
    startPart: 0,
    taskId: 'T-1',
  };

  it('names the shift in cells and who the card came from', () => {
    const chips = planPatchChangeChips(
      { ...base, assigneeId: 'linus', changes: ['schedule'], startDay: 3 },
      current,
      3
    );
    expect(chips).toEqual([
      { assigneeId: 'guido', kind: 'from' },
      { cells: 6, kind: 'shift' },
    ]);
    expect(planPatchChangeTone(chips)).toBe('in');
  });

  it('shows a reassignment on the same dates without a shift', () => {
    expect(
      planPatchChangeChips({ ...base, assigneeId: 'linus', changes: ['schedule'] }, current, 3)
    ).toEqual([{ assigneeId: 'guido', kind: 'from' }]);
  });

  it('shows duration as from → to and a move earlier as a negative shift', () => {
    const chips = planPatchChangeChips(
      { ...base, changes: ['schedule', 'duration'], duration: 9, startDay: 0, startPart: 2 },
      current,
      3
    );
    expect(chips).toEqual([
      { cells: -1, kind: 'shift' },
      { from: 6, kind: 'duration', to: 9 },
    ]);
    expect(planPatchChangeTone(chips)).toBe('shift');
  });

  it('marks a split, an add, an add from the backlog, a removal and a move to another sprint', () => {
    expect(planPatchChangeChips({ ...base, changes: ['segments'] }, current, 3)).toEqual([{ kind: 'segments' }]);
    expect(planPatchChangeChips(base, undefined, 3)).toEqual([{ kind: 'add' }]);
    expect(planPatchChangeChips({ ...base, syncToTracker: true }, undefined, 3)).toEqual([{ kind: 'fromBacklog' }]);
    const removal = planPatchChangeChips({ ...base, remove: true }, current, 3);
    expect(removal).toEqual([{ kind: 'remove' }]);
    expect(planPatchChangeTone(removal)).toBe('out');
    expect(planPatchChangeChips({ ...base, moveToSprintId: 8, remove: true }, current, 3)).toEqual([
      { kind: 'move', sprintId: 8 },
    ]);
  });
});
