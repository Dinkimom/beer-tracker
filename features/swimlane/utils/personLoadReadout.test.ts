import type { SwimlanePointTotals } from '@/features/swimlane/hooks/useSwimlaneLayoutHelpers';

import { describe, expect, it } from 'vitest';

import { resolvePersonLoadReadout } from './personLoadReadout';

function totals(overrides: Partial<SwimlanePointTotals> = {}): SwimlanePointTotals {
  return {
    completedSP: 0,
    completedTP: 0,
    hasVolumeTasks: true,
    hideTestPoints: false,
    percentSP: 0,
    percentTP: 0,
    totalSP: 0,
    totalTP: 0,
    unestimatedSP: 0,
    unestimatedTP: 0,
    ...overrides,
  };
}

const velocity = { averageSp: 8, averageTp: 6, spSprintCount: 3, tpSprintCount: 3 };

describe('resolvePersonLoadReadout', () => {
  it('разработчик: SP против велосити в SP, перегруз — разница', () => {
    expect(resolvePersonLoadReadout(totals({ totalSP: 11, totalTP: 2 }), 'developer', velocity)).toEqual({
      capacity: 8,
      over: 3,
      share: 1,
      unit: 'sp',
      used: 11,
    });
  });

  it('тестировщик: TP против велосити в TP', () => {
    expect(resolvePersonLoadReadout(totals({ totalSP: 0, totalTP: 3 }), 'tester', velocity)).toEqual({
      capacity: 6,
      over: 0,
      share: 0.5,
      unit: 'tp',
      used: 3,
    });
  });

  it('без истории велосити — только занятое, в очках шапки строки', () => {
    expect(resolvePersonLoadReadout(totals({ totalSP: 0, totalTP: 4 }), 'tester', undefined)).toEqual({
      capacity: null,
      over: 0,
      share: null,
      unit: 'tp',
      used: 4,
    });
  });

  it('велосити ноль: любая работа — перегруз', () => {
    const zero = { averageSp: 0, averageTp: null, spSprintCount: 2, tpSprintCount: 0 };
    expect(resolvePersonLoadReadout(totals({ totalSP: 2 }), 'developer', zero)).toMatchObject({ over: 2, share: 1 });
    expect(resolvePersonLoadReadout(totals(), 'developer', zero)).toMatchObject({ over: 0, share: 0 });
  });
});
