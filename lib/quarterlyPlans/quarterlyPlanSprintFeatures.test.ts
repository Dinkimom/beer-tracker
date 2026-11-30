import type { QuarterlyPlan } from './quarterlyPlanTypes';

import { describe, expect, it } from 'vitest';

import { expectedPlanFeatures, planTermOfFeature, titleKey } from './quarterlyPlanSprintFeatures';

/** Q4 2026: неделя 0 — 28.09–02.10, неделя 2 — 12.10–16.10, неделя 3 — 19.10–23.10. */
const SPRINT = { endDate: '2026-10-24', startDate: '2026-10-13' };

function plan(overrides: Partial<QuarterlyPlan> = {}): QuarterlyPlan {
  return {
    assignments: [],
    directions: [{ id: 'dir', teamId: 'team', title: 'Checkout' }],
    epics: [],
    links: [],
    notes: [],
    quarter: 4,
    sprintCards: {},
    teams: [{ boardId: 7, id: 'team', members: [], sprints: [], title: 'Team' }],
    trackerEpics: {},
    year: 2026,
    ...overrides,
  };
}

const epic = (id: string, extra: Partial<QuarterlyPlan['epics'][number]> = {}) => ({
  directionId: 'dir',
  id,
  status: 'backlog' as const,
  title: id,
  ...extra,
});
const weeksOf = (id: string, epicId: string, startWeek: number, weeks: number) => ({
  epicId,
  id,
  memberId: 'ann',
  startWeek,
  weeks,
});
const noBoard = { draftTitles: new Set<string>(), keys: new Set<string>() };

describe('planTermOfFeature', () => {
  it('срок эпика — от первой до последней полосы, вместе с его задачами', () => {
    const term = planTermOfFeature(
      [
        plan({
          assignments: [weeksOf('a1', 'e1', 1, 1), { days: 2, epicId: 't1', id: 'a2', memberId: 'ann', startDay: 16, startWeek: 3, weeks: 1 }],
          epics: [epic('e1', { issueKey: 'F-1' }), epic('t1', { parentEpicId: 'e1' })],
        }),
      ],
      'F-1',
      SPRINT
    );
    expect(term).toEqual({ endDate: '2026-10-21', startDate: '2026-10-05', state: 'endsInSprint' });
  });

  it('по ключу направления срок — по всем его эпикам; позже спринта — later', () => {
    const term = planTermOfFeature(
      [
        plan({
          assignments: [weeksOf('a1', 'e1', 2, 1), weeksOf('a2', 'e2', 5, 2)],
          directions: [{ id: 'dir', issueKey: 'F-10', teamId: 'team', title: 'Checkout' }],
          epics: [epic('e1'), epic('e2')],
        }),
      ],
      'F-10',
      SPRINT
    );
    expect(term).toEqual({ endDate: '2026-11-13', startDate: '2026-10-12', state: 'later' });
  });

  it('срок кончился до спринта — overdue; строки или полос нет — null', () => {
    const withEpic = plan({ assignments: [weeksOf('a1', 'e1', 0, 2)], epics: [epic('e1', { issueKey: 'F-1' })] });
    expect(planTermOfFeature([withEpic], 'F-1', SPRINT)?.state).toBe('overdue');
    expect(planTermOfFeature([withEpic], 'F-2', SPRINT)).toBeNull();
    expect(planTermOfFeature([plan({ epics: [epic('e1', { issueKey: 'F-1' })] })], 'F-1', SPRINT)).toBeNull();
  });

  it('строка в планах двух кварталов — срок общий', () => {
    const q4 = plan({ assignments: [weeksOf('a1', 'e1', 12, 1)], epics: [epic('e1', { issueKey: 'F-1' })] });
    const q1 = plan({ assignments: [weeksOf('a1', 'e1', 0, 1)], epics: [epic('e1', { issueKey: 'F-1' })], quarter: 1, year: 2027 });
    const term = planTermOfFeature([q4, q1], 'F-1', SPRINT);
    expect(term?.startDate).toBe('2026-12-21');
    expect(term?.endDate.startsWith('2027-01')).toBe(true);
  });
});

describe('expectedPlanFeatures', () => {
  const base = plan({
    assignments: [weeksOf('a1', 'e1', 3, 2), weeksOf('a2', 'e2', 2, 1), weeksOf('a3', 'e3', 5, 1), weeksOf('a4', 'e4', 2, 1)],
    epics: [
      epic('e1', { title: 'Fiscal export' }),
      epic('e2', { issueKey: 'F-2', title: 'Receipts' }),
      epic('e3', { title: 'Later' }),
      epic('e4', { status: 'done', title: 'Done' }),
    ],
  });

  it('эпики с полосами в окне спринта: привязанный — с ключом, непривязанный — без', () => {
    expect(expectedPlanFeatures([base], 7, SPRINT, noBoard)).toEqual([
      { directionTitle: 'Checkout', endDate: '2026-10-30', title: 'Fiscal export' },
      { directionTitle: 'Checkout', endDate: '2026-10-16', issueKey: 'F-2', title: 'Receipts' },
    ]);
  });

  it('не предлагает то, что уже на доске: ключ, задача эпика, черновая строка с тем же названием', () => {
    const withTask = { ...base, epics: [...base.epics, epic('t2', { issueKey: 'F-21', parentEpicId: 'e2' })] };
    const titles = (keys: string[], drafts: string[] = []) =>
      expectedPlanFeatures([withTask], 7, SPRINT, {
        draftTitles: new Set(drafts.map(titleKey)),
        keys: new Set(keys),
      }).map((row) => row.title);
    expect(titles(['F-2'])).toEqual(['Fiscal export']);
    expect(titles(['F-21'])).toEqual(['Fiscal export']);
    expect(titles([], [' fiscal EXPORT '])).toEqual(['Receipts']);
  });

  it('направление уже строка доски — его эпики не предлагаются; чужая доска — ничего', () => {
    const keyed = { ...base, directions: [{ id: 'dir', issueKey: 'F-10', teamId: 'team', title: 'Checkout' }] };
    expect(expectedPlanFeatures([keyed], 7, SPRINT, { ...noBoard, keys: new Set(['F-10']) })).toEqual([]);
    expect(expectedPlanFeatures([base], 99, SPRINT, noBoard)).toEqual([]);
  });
});
