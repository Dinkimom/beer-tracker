import { describe, expect, it } from 'vitest';

import { getSprintWorkingDayIndex } from './dateUtils';

/** Спринт со вторника 13.10.2026, девять рабочих дней: последний — пятница 23.10. */
const START = new Date(2026, 9, 13, 12);

describe('getSprintWorkingDayIndex', () => {
  it('считает рабочие дни спринта, выходные пропускает', () => {
    expect(getSprintWorkingDayIndex(START, 9, '2026-10-13')).toBe(0);
    expect(getSprintWorkingDayIndex(START, 9, '2026-10-19')).toBe(4);
    expect(getSprintWorkingDayIndex(START, 9, '2026-10-23')).toBe(8);
  });

  it('дата вне рабочих дней спринта — null', () => {
    expect(getSprintWorkingDayIndex(START, 9, '2026-10-12')).toBeNull();
    expect(getSprintWorkingDayIndex(START, 9, '2026-10-17')).toBeNull();
    expect(getSprintWorkingDayIndex(START, 9, '2026-10-26')).toBeNull();
  });

  it('берёт дату из строки с временем', () => {
    expect(getSprintWorkingDayIndex(START, 9, '2026-10-14T10:00:00.000Z')).toBe(1);
  });
});
