import type { SprintContextPayload } from './sprintContextTypes';

import { describe, expect, it } from 'vitest';

import { buildSprintContextCapacity } from './sprintContextCapacity';
import { compactSprintContext } from './sprintContextCompact';

function payload(): SprintContextPayload {
  const base: SprintContextPayload = {
    agenda: [],
    availability: [
      { endDate: '2026-09-08', eventType: 'vacation', id: 'e1', memberId: 'u1', memberName: 'Аня', startDate: '2026-09-08' },
    ],
    featureLanes: null,
    meta: {
      boardVersion: 'v1',
      calendarDays: [
        { date: '2026-09-07', day: 0 },
        { date: '2026-09-08', day: 1 },
      ],
      legend: { day: 'd', note: 'n', part: 'p' },
      organizationId: 'org-1',
      partsPerDay: 3,
      schemaVersion: 2,
      sprintId: 7,
    },
    notes: [
      {
        assigneeId: 'u1',
        assigneeName: 'Аня',
        authorName: null,
        day: 0,
        height: 1,
        id: 'n1',
        kind: 'text',
        part: 2,
        pendingApproval: true,
        text: 'Проверить\nрелиз',
        width: 2,
      },
    ],
    positions: [
      {
        assigneeId: 'u1',
        assigneeName: 'Аня',
        duration: 4,
        isQa: false,
        labels: ['agent-ready'],
        plannedDuration: null,
        plannedStartDay: null,
        plannedStartPart: null,
        schedule: { notStartedForDays: 1, partsLeft: 4, state: 'overdue' },
        startDay: 0,
        startPart: 0,
        statusCategory: 'todo',
        statusDisplay: 'Open',
        storyPoints: 3,
        summary: 'Сделать экспорт',
        taskId: 'RND-1',
      },
      {
        assigneeId: 'u1',
        assigneeName: 'Аня',
        duration: 1,
        inTrackerSprint: false,
        isQa: true,
        plannedDuration: null,
        plannedStartDay: null,
        plannedStartPart: null,
        startDay: 0,
        startPart: 0,
        taskId: 'RND-2',
      },
    ],
    sprintGoals: {
      delivery: [{ done: false, id: 'g1', planRow: { quarter: 3, rowId: 'r1', year: 2026 }, text: 'Выпустить экспорт' }],
      discovery: [],
    },
    taskLinks: [{ fromAnchor: null, fromTaskId: 'RND-1', id: 'l1', toAnchor: null, toTaskId: 'RND-3' }],
    teamMembers: [
      { assigneeId: 'u1', assigneeName: 'Аня', platforms: ['web'], role: 'developer' },
      { assigneeId: 'u2', assigneeName: 'Борис', role: 'tester' },
    ],
    unplannedTasks: [
      {
        assigneeName: 'Аня',
        boardCard: { assigneeId: 'u1', duration: 3, source: 'tracker_dates', startDay: 0, startPart: 0 },
        deadline: '2026-09-07',
        start: '2026-09-07',
        storyPoints: 2,
        summary: 'По датам трекера',
        taskId: 'RND-3',
        testPoints: 1,
      },
      { summary: 'Только в бэклоге', taskId: 'RND-4' },
    ],
  };
  return { ...base, capacity: buildSprintContextCapacity(base) };
}

describe('compactSprintContext', () => {
  const compact = compactSprintContext({ ...payload(), pendingProposal: { proposalId: 'p1' } });

  it('одна строка на карточку: исполнитель, ключ, старт, длина, оценка, статус, метки, флаги', () => {
    expect(compact.cards).toEqual([
      'Аня | RND-1 | d0p0 2026-09-07 | +4 → 2026-09-08 | SP 3 | todo (Open) | labels: agent-ready | overdue, not started 1d | Сделать экспорт',
      'Аня | RND-2 | d0p0 2026-09-07 | +1 → 2026-09-07 | SP - | - | - | qa, hidden | -',
    ]);
  });

  it('задача без позиции: место на доске по датам трекера или бэклог', () => {
    expect(compact.backlog).toEqual([
      'Аня | RND-3 | d0p0 2026-09-07 +3 → 2026-09-07 | SP 2/TP 1 | - | - | 2026-09-07..2026-09-07 | По датам трекера',
      '- | RND-4 | backlog | SP - | - | - | - | Только в бэклоге',
    ]);
  });

  it('люди: id для операций, нагрузка по видимой доске, пересечения и дни отсутствия', () => {
    expect(compact.people).toEqual([
      'Аня | u1 | developer (web) | load: 4/3 | overlaps: 2026-09-07 p0: RND-1+RND-3; 2026-09-07 p1: RND-1+RND-3; 2026-09-07 p2: RND-1+RND-3 | away: 2026-09-08 | -',
      'Борис | u2 | tester | load: 0 | - | - | -',
    ]);
  });

  it('заметки, цели и связи — строками; дни — массивом дат', () => {
    expect(compact.notes).toEqual(['Аня | n1 | d0p2 | w2 | text | draft | Проверить релиз']);
    expect(compact.goals).toEqual(['delivery | open | Выпустить экспорт | g1 | planRow 2026/3/r1']);
    expect(compact.links).toEqual(['RND-1 → RND-3 | l1']);
    expect(compact.meta.days).toEqual(['2026-09-07', '2026-09-08']);
    expect(compact.meta.boardVersion).toBe('v1');
  });

  it('не несёт полей полного вида, блоки сверх доски проходят как есть', () => {
    expect(compact).not.toHaveProperty('positions');
    expect(compact).not.toHaveProperty('agenda');
    expect(compact).not.toHaveProperty('capacity');
    expect(compact).toHaveProperty('pendingProposal', { proposalId: 'p1' });
  });
});
