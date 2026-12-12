import type { SprintContextPosition, SprintContextUnplannedTask } from './sprintContextTypes';

import { describe, expect, it } from 'vitest';

import {
  sprintContextDraftSourcePositions,
  sprintContextVisiblePositions,
  trackerDatesBoardCard,
} from './sprintContextBoardCards';

/** Пн 7 — Пт 11 сентября 2026. */
const calendarDays = ['2026-09-07', '2026-09-08', '2026-09-09', '2026-09-10', '2026-09-11'].map(
  (date, day) => ({ date, day })
);
const scale = { estimateUnit: 'timeslot', timeslotsPerDay: 3 } as const;

function position(taskId: string, extra: Partial<SprintContextPosition> = {}): SprintContextPosition {
  return {
    assigneeId: 'u1',
    duration: 3,
    isQa: false,
    plannedDuration: null,
    plannedStartDay: null,
    plannedStartPart: null,
    startDay: 0,
    startPart: 0,
    taskId,
    ...extra,
  };
}

describe('trackerDatesBoardCard', () => {
  it('ставит карточку от первого слота дня начала до последнего слота дня срока (S7)', () => {
    const card = trackerDatesBoardCard({
      calendarDays,
      scale,
      task: { assignee: 'u1', deadline: '2026-09-09', id: 'RND-1', start: '2026-09-08', team: 'Back' },
    });
    expect(card).toEqual({
      assigneeId: 'u1',
      duration: 6,
      endDate: '2026-09-09',
      source: 'tracker_dates',
      startDate: '2026-09-08',
      startDay: 1,
      startPart: 0,
    });
  });

  it('считает части дня по шкале организации, а не по шкале по умолчанию', () => {
    const card = trackerDatesBoardCard({
      calendarDays,
      scale: { estimateUnit: 'timeslot', timeslotsPerDay: 2 },
      task: { assignee: 'u1', deadline: '2026-09-08', id: 'RND-1', start: '2026-09-07', team: 'Back' },
    });
    expect(card?.duration).toBe(4);
  });

  it('без исполнителя берёт дорожку тестировщика', () => {
    const card = trackerDatesBoardCard({
      calendarDays,
      scale,
      task: { deadline: '2026-09-07', id: 'RND-1', qaEngineer: 'qa1', start: '2026-09-07', team: 'QA' },
    });
    expect(card?.assigneeId).toBe('qa1');
  });

  it('не строит карточку без дат, без исполнителя и со сроком за концом спринта (T4)', () => {
    expect(trackerDatesBoardCard({ calendarDays, scale, task: { assignee: 'u1', id: 'RND-1', team: 'Back' } })).toBeNull();
    expect(
      trackerDatesBoardCard({ calendarDays, scale, task: { deadline: '2026-09-08', id: 'RND-1', team: 'Back' } })
    ).toBeNull();
    expect(
      trackerDatesBoardCard({
        calendarDays,
        scale,
        task: { assignee: 'u1', deadline: '2026-09-15', id: 'RND-1', start: '2026-09-10', team: 'Back' },
      })
    ).toBeNull();
  });
});

describe('sprintContextVisiblePositions', () => {
  const dated: SprintContextUnplannedTask = {
    boardCard: { assigneeId: 'u2', duration: 3, source: 'tracker_dates', startDay: 2, startPart: 0 },
    summary: 'По датам',
    taskId: 'RND-3',
  };

  it('прячет карточку задачи, ушедшей из спринта, и добавляет карточки задач без позиции', () => {
    const visible = sprintContextVisiblePositions({
      positions: [position('RND-1'), position('RND-2', { inTrackerSprint: false })],
      unplannedTasks: [dated, { summary: 'В бэклоге спринта', taskId: 'RND-4' }],
    });
    expect(visible.map((item) => item.taskId)).toEqual(['RND-1', 'RND-3']);
    expect(visible[1]).toMatchObject({ assigneeId: 'u2', duration: 3, startDay: 2, startPart: 0 });
  });

  it('задачу с позицией считает по позиции, а не по датам трекера', () => {
    const visible = sprintContextVisiblePositions({
      positions: [position('RND-3', { startDay: 4 })],
      unplannedTasks: [dated],
    });
    expect(visible).toHaveLength(1);
    expect(visible[0]?.startDay).toBe(4);
  });

  it('черновик сравнивается со всеми позициями и карточками по датам трекера', () => {
    const source = sprintContextDraftSourcePositions({
      positions: [position('RND-1'), position('RND-2', { inTrackerSprint: false })],
      unplannedTasks: [dated, { summary: 'В бэклоге спринта', taskId: 'RND-4' }],
    });
    expect(source.map((item) => item.taskId)).toEqual(['RND-1', 'RND-2', 'RND-3']);
  });
});
