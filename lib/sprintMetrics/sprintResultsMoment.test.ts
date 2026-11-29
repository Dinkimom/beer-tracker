import type { SprintBeerScoreResponse } from './sprintAchievements';

import { describe, expect, it } from 'vitest';

import { markSprintResultsSeen, shouldAnnounceSprintResults, sprintResultsVerdict } from './sprintResultsMoment';

const END = '2026-10-10T18:00:00.000Z';
const DAY_MS = 24 * 60 * 60 * 1000;

function response(status: 'final' | 'forecast', endDate = END): SprintBeerScoreResponse {
  return {
    achievements: [],
    score: { components: [], glasses: 4.3, status, total: 86 },
    sprint: { endDate, name: 'Sprint 14' },
    state: 'ready',
  };
}

function announce(overrides: Partial<Parameters<typeof shouldAnnounceSprintResults>[0]> = {}): boolean {
  return shouldAnnounceSprintResults({
    nowMs: Date.parse(END) + 6 * DAY_MS,
    response: response('final'),
    seenSprintIds: [],
    sprintId: 14,
    ...overrides,
  });
}

describe('shouldAnnounceSprintResults', () => {
  it('announces a recently closed sprint once', () => {
    expect(announce()).toBe(true);
    expect(announce({ seenSprintIds: markSprintResultsSeen([], 14) })).toBe(false);
    expect(announce({ seenSprintIds: [13] })).toBe(true);
  });

  it('stays silent for a running sprint, an old sprint and a missing score', () => {
    expect(announce({ response: response('forecast') })).toBe(false);
    expect(announce({ nowMs: Date.parse(END) + 15 * DAY_MS })).toBe(false);
    expect(announce({ response: undefined })).toBe(false);
    expect(announce({ response: { achievements: [], score: null, sprint: null, state: 'pending' } })).toBe(false);
    expect(announce({ response: response('final', 'not a date') })).toBe(false);
  });
});

describe('markSprintResultsSeen', () => {
  it('keeps ids unique and drops the oldest beyond the limit', () => {
    expect(markSprintResultsSeen([1, 2], 1)).toEqual([2, 1]);
    const many = Array.from({ length: 60 }, (_, index) => index);
    const next = markSprintResultsSeen(many, 100);
    expect(next).toHaveLength(50);
    expect(next.at(-1)).toBe(100);
    expect(next).not.toContain(0);
  });
});

describe('sprintResultsVerdict', () => {
  it('names the sprint by its glasses', () => {
    expect(sprintResultsVerdict(5)).toBe('great');
    expect(sprintResultsVerdict(4.3)).toBe('good');
    expect(sprintResultsVerdict(3)).toBe('fair');
    expect(sprintResultsVerdict(1.2)).toBe('weak');
  });
});
