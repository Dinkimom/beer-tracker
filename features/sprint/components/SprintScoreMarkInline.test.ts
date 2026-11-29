import { describe, expect, it } from 'vitest';

import { formatSprintScoreGlasses, sprintScoreMugFill } from './SprintScoreMarkInline';

describe('sprintScoreMugFill', () => {
  it('fills mugs one by one, the last one partially', () => {
    const fills = [0, 1, 2, 3, 4].map((index) => sprintScoreMugFill(3.6, index));
    expect(fills.slice(0, 3)).toEqual([1, 1, 1]);
    expect(fills[3]).toBeCloseTo(0.6, 6);
    expect(fills[4]).toBe(0);
  });

  it('stays within 0–1 for out-of-range and non-finite scores', () => {
    expect(sprintScoreMugFill(-1, 0)).toBe(0);
    expect(sprintScoreMugFill(99, 4)).toBe(1);
    expect(sprintScoreMugFill(Number.NaN, 0)).toBe(0);
  });
});

describe('formatSprintScoreGlasses', () => {
  it('uses a decimal comma outside English', () => {
    expect(formatSprintScoreGlasses(3.6, 'ru')).toBe('3,6');
    expect(formatSprintScoreGlasses(3.6, 'en')).toBe('3.6');
    expect(formatSprintScoreGlasses(4, 'ru')).toBe('4');
  });

  it('clamps to 0–5', () => {
    expect(formatSprintScoreGlasses(7, 'en')).toBe('5');
    expect(formatSprintScoreGlasses(Number.NaN, 'en')).toBe('0');
  });
});
