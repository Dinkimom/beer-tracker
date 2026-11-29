import type { TaskPosition } from '@/types';

import { describe, expect, it } from 'vitest';

import { timeslotsToStoryPoints } from '@/lib/pointsUtils';

import { resolveContextMenuPlanItems } from './contextMenuPlanItems';

const position = (duration: number, segments?: TaskPosition['segments']): TaskPosition => ({
  assignee: 'dev1',
  duration,
  segments,
  startDay: 0,
  startPart: 0,
  taskId: 'T-1',
});

const base = {
  canChangeParent: true,
  canSplitPhase: true,
  isBacklogTask: false,
  isKanbanView: false,
  onTimeline: true,
  position: position(3),
};

describe('resolveContextMenuPlanItems', () => {
  it('на свимлейне показывает оценку, родителя и отрезки', () => {
    expect(resolveContextMenuPlanItems(base)).toEqual({
      showEstimate: true,
      showParent: true,
      showSplitPhase: true,
      suggestedEstimate: timeslotsToStoryPoints(3),
    });
  });

  it('в канбане нет оценки и отрезков, родитель остаётся', () => {
    expect(resolveContextMenuPlanItems({ ...base, isKanbanView: true })).toMatchObject({
      showEstimate: false,
      showParent: true,
      showSplitPhase: false,
    });
  });

  it('у задачи бэклога нет оценки и родителя', () => {
    expect(
      resolveContextMenuPlanItems({ ...base, isBacklogTask: true, onTimeline: false, position: undefined })
    ).toMatchObject({ showEstimate: false, showParent: false, showSplitPhase: false });
  });

  it('отрезки — только у карточки на плане длиннее одной ячейки', () => {
    expect(resolveContextMenuPlanItems({ ...base, position: position(1) }).showSplitPhase).toBe(false);
    expect(resolveContextMenuPlanItems({ ...base, position: undefined }).showSplitPhase).toBe(false);
    expect(resolveContextMenuPlanItems({ ...base, canSplitPhase: false }).showSplitPhase).toBe(false);
  });

  it('длину карточки из отрезков считает суммой отрезков', () => {
    const split = position(1, [
      { duration: 2, startDay: 0, startPart: 0 },
      { duration: 3, startDay: 2, startPart: 0 },
    ]);
    const items = resolveContextMenuPlanItems({ ...base, position: split });
    expect(items.showSplitPhase).toBe(true);
    expect(items.suggestedEstimate).toBe(timeslotsToStoryPoints(5));
  });
});
