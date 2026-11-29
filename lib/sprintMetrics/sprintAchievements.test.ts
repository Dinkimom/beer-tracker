import type { SprintAchievementKey } from './sprintAchievements';
import type { SprintIssueFact, SprintMetricsRecord } from './sprintMetricsTypes';

import { describe, expect, it } from 'vitest';

import { buildSprintBeerScoreResponse } from './sprintAchievements';

function fact(overrides: Partial<SprintIssueFact> = {}): SprintIssueFact {
  return {
    added: false,
    carriedOver: false,
    category: 'feature',
    codingDays: 0,
    committed: true,
    cycleDays: null,
    declined: false,
    done: false,
    doneShare: null,
    dwell: {},
    key: 'CM-1',
    removed: false,
    spEnd: 5,
    spStart: 5,
    team: null,
    tpEnd: 0,
    waitingDays: 0,
    ...overrides,
  };
}

/** Закрытая задача: 2 дня работы и `waitingDays` ожидания, закрыта в середине спринта. */
function doneFact(overrides: Partial<SprintIssueFact> = {}): SprintIssueFact {
  return fact({ codingDays: 2, cycleDays: 4, done: true, doneShare: 0.5, waitingDays: 2, ...overrides });
}

function doneFacts(count: number, overrides: Partial<SprintIssueFact> = {}): SprintIssueFact[] {
  return Array.from({ length: count }, (_, index) => doneFact({ key: `CM-${index + 1}`, ...overrides }));
}

/** Спринт № `number`: двухнедельные спринты подряд с января 2025. */
function record(number: number, overrides: Partial<SprintMetricsRecord> = {}): SprintMetricsRecord {
  const startMs = Date.UTC(2025, 0, 6, 6) + (number - 1) * 14 * 24 * 60 * 60 * 1000;
  return {
    computedAt: '2026-01-01T00:00:00.000Z',
    endDate: new Date(startMs + 11.5 * 24 * 60 * 60 * 1000).toISOString(),
    facts: doneFacts(3),
    frozen: true,
    goals: { done: 2, total: 2 },
    name: `Sprint ${number}`,
    open: false,
    sprintId: number,
    startDate: new Date(startMs).toISOString(),
    ...overrides,
  };
}

function earned(records: SprintMetricsRecord[], sprintId: number, scopeHistoryAvailable = true) {
  const response = buildSprintBeerScoreResponse({ pending: 0, records, windowStart: '' }, sprintId, scopeHistoryAvailable);
  const keys = response.achievements.filter((item) => item.earned).map((item) => item.key);
  const valuesOf = (key: SprintAchievementKey) => response.achievements.find((item) => item.key === key)?.values;
  return { all: response.achievements.map((item) => item.key), keys, valuesOf };
}

describe('sprint achievements', () => {
  it('gives nothing to an open sprint but lists what can be earned', () => {
    const result = earned([record(1, { computedAt: '2025-01-15T00:00:00.000Z', frozen: false, open: true })], 1);
    expect(result.keys).toEqual([]);
    expect(result.all).toHaveLength(7);
  });

  it('gives «bottoms up», «dry law», «no foam» and «even pour» to a clean sprint', () => {
    const result = earned([record(1)], 1);
    expect(result.keys).toEqual(['bottomsUp', 'dryLaw', 'noFoam', 'evenPour']);
    expect(result.valuesOf('bottomsUp')).toEqual({ committed: 3 });
  });

  it('takes «bottoms up» and «no foam» away when a committed task is carried over', () => {
    const facts = [...doneFacts(3), fact({ carriedOver: true, key: 'CM-9' })];
    expect(earned([record(1, { facts })], 1).keys).toEqual(['dryLaw', 'evenPour']);
  });

  it('takes «dry law» away when a task was added mid-sprint', () => {
    const facts = [...doneFacts(3), doneFact({ added: true, committed: false, key: 'CM-9' })];
    expect(earned([record(1, { facts })], 1).keys).not.toContain('dryLaw');
  });

  it('does not list «dry law» when the tracker has no sprint membership history', () => {
    expect(earned([record(1)], 1, false).all).not.toContain('dryLaw');
  });

  it('gives no process achievements when less than 70% of committed work is done', () => {
    // Закрыта одна задача из трёх, две сняты: переноса и добавлений нет, но и работы нет.
    const facts = [doneFact(), fact({ key: 'CM-2', removed: true }), fact({ key: 'CM-3', removed: true })];
    expect(earned([record(1, { facts })], 1).keys).toEqual([]);
  });

  it('takes «even pour» away when the work closes in the last days', () => {
    const result = earned([record(1, { facts: doneFacts(3, { doneShare: 0.95 }) })], 1);
    expect(result.keys).not.toContain('evenPour');
    expect(result.valuesOf('evenPour')).toEqual({ latePercent: 100 });
  });

  it('gives «streak» on the third sprint in a row with 4+ glasses', () => {
    const records = [1, 2, 3].map((number) => record(number));
    expect(earned(records, 2).keys).not.toContain('streak');
    expect(earned(records, 3).keys).toContain('streak');
    expect(earned(records, 3).valuesOf('streak')).toEqual({ count: 3 });
  });

  it('breaks the «streak» on a weak sprint', () => {
    const records = [record(1), record(2, { facts: [fact()], goals: { done: 0, total: 2 } }), record(3)];
    expect(earned(records, 3).valuesOf('streak')).toEqual({ count: 1 });
  });

  it('gives records only against three past sprints and only when beaten', () => {
    const past = [1, 2, 3].map((number) => record(number));
    const better = record(4, { facts: doneFacts(3, { cycleDays: 3, waitingDays: 1 }) });
    const same = record(4);
    expect(earned([...past, better], 4).keys).toEqual(expect.arrayContaining(['flowRecord', 'cycleRecord']));
    expect(earned([...past, better], 4).valuesOf('cycleRecord')).toEqual({ days: 3, sprints: 3 });
    expect(earned([...past, same], 4).keys).not.toContain('flowRecord');
    expect(earned([past[0] as SprintMetricsRecord, { ...better, sprintId: 2, startDate: past[1]?.startDate ?? '' }], 2).keys)
      .not.toContain('flowRecord');
  });

  it('reports pending and unavailable sprints without achievements', () => {
    const metrics = { pending: 1, records: [record(1)], windowStart: '' };
    expect(buildSprintBeerScoreResponse(metrics, 5, true)).toEqual({
      achievements: [],
      score: null,
      sprint: null,
      state: 'pending',
    });
    expect(buildSprintBeerScoreResponse({ ...metrics, pending: 0 }, 5, true).state).toBe('unavailable');
  });
});
