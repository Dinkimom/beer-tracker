import type { BeerScore, BeerScoreComponentKey } from './beerScore';
import type { SprintIssueFact, SprintMetricsRecord } from './sprintMetricsTypes';

import { describe, expect, it } from 'vitest';

import { computeBeerScore, sprintElapsedShare } from './beerScore';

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

/** Закрытая задача с потоком: 2 дня работы, `waitingDays` ожидания. */
function doneFact(overrides: Partial<SprintIssueFact> = {}): SprintIssueFact {
  return fact({ codingDays: 2, cycleDays: 4, done: true, doneShare: 0.5, waitingDays: 2, ...overrides });
}

// Пн 2 июня — пт 13 июня 2025.
function record(overrides: Partial<SprintMetricsRecord> = {}): SprintMetricsRecord {
  return {
    computedAt: '2025-07-01T00:00:00.000Z',
    endDate: '2025-06-13T18:00:00.000Z',
    facts: [],
    frozen: true,
    goals: { done: 0, total: 0 },
    name: 'Sprint 7',
    open: false,
    sprintId: 7,
    startDate: '2025-06-02T06:00:00.000Z',
    ...overrides,
  };
}

function score(overrides: Partial<SprintMetricsRecord>, history: SprintMetricsRecord[] = []): BeerScore {
  return computeBeerScore({ history, record: record(overrides), scopeHistoryAvailable: true });
}

function component(result: BeerScore, key: BeerScoreComponentKey) {
  const found = result.components.find((item) => item.key === key);
  if (!found) throw new Error(`no component ${key}`);
  return found;
}

/** Два прошлых спринта с эффективностью потока 50%. */
const HISTORY = [5, 6].map((sprintId) =>
  record({ facts: [doneFact()], sprintId, startDate: `2025-0${sprintId - 1}-05T06:00:00.000Z` })
);

describe('computeBeerScore', () => {
  it('gives nothing to a closed sprint where nothing was done', () => {
    const result = score({ facts: [fact(), fact({ key: 'CM-2', tpEnd: 2 })], goals: { done: 0, total: 3 } });
    expect(result.status).toBe('final');
    // Объём не менялся, но очки за процесс идут только вместе со сделанным.
    expect(result.total).toBe(0);
    expect(result.glasses).toBe(0);
    expect(component(result, 'scope').maxPoints).toBeGreaterThan(0);
  });

  it('gives 5 glasses to a sprint with everything done evenly', () => {
    const result = score(
      { facts: [doneFact({ tpEnd: 2 }), doneFact({ key: 'CM-2' })], goals: { done: 2, total: 2 } },
      HISTORY
    );
    expect(result.total).toBe(100);
    expect(result.glasses).toBe(5);
    expect(result.components.every((item) => item.gap == null)).toBe(true);
  });

  it('scales goals and say/do linearly, without thresholds', () => {
    const result = score({
      facts: [doneFact({ spStart: 3 }), fact({ key: 'CM-2', spStart: 1 })],
      goals: { done: 1, total: 4 },
    });
    const goals = component(result, 'goals');
    const sayDo = component(result, 'sayDo');
    expect(goals.points / goals.maxPoints).toBeCloseTo(0.25, 1);
    expect(sayDo.points / sayDo.maxPoints).toBeCloseTo(0.75, 1);
  });

  it('does not reward removing unfinished tasks from the sprint', () => {
    const kept = score({ facts: [doneFact(), fact({ key: 'CM-2' })] });
    const removed = score({ facts: [doneFact(), fact({ key: 'CM-2', removed: true })] });
    expect(component(removed, 'sayDo').points).toBe(component(kept, 'sayDo').points);
    expect(removed.total).toBeLessThan(kept.total);
  });

  it('scales process points by the delivered share', () => {
    const result = score({ facts: [doneFact(), fact({ key: 'CM-2' })] });
    const scope = component(result, 'scope');
    const rhythm = component(result, 'rhythm');
    // Объём стабилен и ритм ровный, но закрыта половина взятого.
    expect(scope.points / scope.maxPoints).toBeCloseTo(0.5, 1);
    expect(rhythm.points / rhythm.maxPoints).toBeCloseTo(0.5, 1);
    expect(rhythm.values.delivered).toBe(50);
  });

  it('drops a component without data and spreads its weight over the rest', () => {
    const result = score({ facts: [doneFact()], goals: { done: 1, total: 1 } });
    // Нет TP и нет истории для эффективности: остаются цели 30, сказал—сделал 30, объём 10, ритм 10.
    expect(component(result, 'testing')).toMatchObject({ gap: 'noData', maxPoints: 0, points: 0 });
    expect(component(result, 'flow')).toMatchObject({ gap: 'noHistory', maxPoints: 0 });
    expect(component(result, 'goals').maxPoints).toBe(37.5);
    expect(result.total).toBe(100);
  });

  it('keeps the goals weight when the team set no goals', () => {
    const result = score({ facts: [doneFact()] });
    expect(component(result, 'goals')).toMatchObject({ gap: 'noGoals', points: 0 });
    expect(component(result, 'goals').maxPoints).toBeGreaterThan(0);
    expect(result.total).toBeLessThan(100);
  });

  it('skips scope stability when the tracker has no sprint field history', () => {
    const result = computeBeerScore({
      history: [],
      record: record({ facts: [doneFact(), doneFact({ added: true, committed: false, key: 'CM-2' })] }),
      scopeHistoryAvailable: false,
    });
    expect(component(result, 'scope')).toMatchObject({ gap: 'noScopeHistory', maxPoints: 0 });
  });

  it('takes scope stability to zero at 50% churn', () => {
    const half = score({
      facts: [doneFact(), doneFact({ key: 'CM-2' }), doneFact({ added: true, committed: false, key: 'CM-3' })],
    });
    const quarter = score({
      facts: [
        ...['CM-1', 'CM-2', 'CM-3', 'CM-4'].map((key) => doneFact({ key })),
        doneFact({ added: true, committed: false, key: 'CM-5' }),
      ],
    });
    expect(component(half, 'scope').points).toBe(0);
    expect(component(quarter, 'scope').points / component(quarter, 'scope').maxPoints).toBeCloseTo(0.5, 1);
  });

  it('scores flow efficiency against the median of previous sprints', () => {
    const same = score({ facts: [doneFact()] }, HISTORY);
    const worse = score({ facts: [doneFact({ codingDays: 1, waitingDays: 3 })] }, HISTORY);
    const older = score({ facts: [doneFact()], startDate: '2025-03-01T06:00:00.000Z' }, HISTORY);
    expect(component(same, 'flow')).toMatchObject({ gap: null, values: { median: 50, percent: 50 } });
    expect(component(same, 'flow').points).toBe(component(same, 'flow').maxPoints);
    // 25% при медиане 50% — половина медианы, ноль.
    expect(component(worse, 'flow').points).toBe(0);
    // Спринты позже этого в историю не идут.
    expect(component(older, 'flow').gap).toBe('noHistory');
  });

  it('takes rhythm down when most work closes in the last fifth of the sprint', () => {
    const even = score({ facts: [doneFact({ doneShare: 0.3 }), doneFact({ doneShare: 0.9, key: 'CM-2', spEnd: 1 })] });
    const rush = score({ facts: [doneFact({ doneShare: 0.85 }), doneFact({ doneShare: 0.95, key: 'CM-2' })] });
    expect(component(even, 'rhythm').points).toBe(component(even, 'rhythm').maxPoints);
    expect(component(rush, 'rhythm')).toMatchObject({ points: 0, values: { latePercent: 100 } });
  });
});

describe('computeBeerScore for an open sprint', () => {
  const open = { frozen: false, open: true };

  it('builds no forecast in the first days', () => {
    const result = score({ ...open, computedAt: '2025-06-02T12:00:00.000Z', facts: [fact()] });
    expect(result).toMatchObject({ components: [], status: 'tooEarly', total: 0 });
  });

  it('projects done volume by pace to the end of the sprint', () => {
    // Конец первой недели — чуть меньше половины рабочего времени; закрыта половина взятого — идём в 100%.
    const result = score({
      ...open,
      computedAt: '2025-06-06T18:00:00.000Z',
      facts: [doneFact({ doneShare: 0.3 }), fact({ key: 'CM-2' })],
    });
    expect(result.status).toBe('forecast');
    expect(component(result, 'sayDo')).toMatchObject({ values: { percent: 50, projected: 100 } });
    expect(component(result, 'sayDo').points).toBe(component(result, 'sayDo').maxPoints);
  });

  it('does not project goals: they count as checked', () => {
    const result = score({
      ...open,
      computedAt: '2025-06-09T06:00:00.000Z',
      facts: [doneFact()],
      goals: { done: 1, total: 4 },
    });
    const goals = component(result, 'goals');
    expect(goals.points / goals.maxPoints).toBeCloseTo(0.25, 1);
  });
});

describe('sprintElapsedShare', () => {
  const start = Date.parse('2025-06-02T06:00:00.000Z');
  const end = Date.parse('2025-06-13T18:00:00.000Z');

  it('does not count the weekend', () => {
    const friday = sprintElapsedShare(start, end, Date.parse('2025-06-07T00:00:00.000Z'));
    const monday = sprintElapsedShare(start, end, Date.parse('2025-06-09T00:00:00.000Z'));
    expect(monday).toBe(friday);
  });

  it('stays within 0–1 outside the sprint', () => {
    expect(sprintElapsedShare(start, end, start - 1000)).toBe(0);
    expect(sprintElapsedShare(start, end, end + 1000)).toBe(1);
  });
});
