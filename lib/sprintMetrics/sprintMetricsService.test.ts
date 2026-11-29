import type { SprintListItem } from '@/types/tracker';

import { describe, expect, it } from 'vitest';

import { resolveMetricsWindowStartMs } from './aggregateSprintMetrics';
import {
  closedSinceComputed,
  needsRecompute,
  resolveSprintEndMs,
  selectSprintsForMetrics,
} from './sprintMetricsService';

function sprint(id: number, startDate: string): SprintListItem {
  return { id, startDate, startDateTime: `${startDate}T06:00:00.000Z` } as SprintListItem;
}

const NOW = Date.parse('2026-10-20T12:00:00.000Z');

describe('resolveMetricsWindowStartMs', () => {
  it('covers the requested number of quarters including the current one', () => {
    expect(new Date(resolveMetricsWindowStartMs(4, NOW)).toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(new Date(resolveMetricsWindowStartMs(1, NOW)).toISOString()).toBe('2026-10-01T00:00:00.000Z');
    expect(new Date(resolveMetricsWindowStartMs(6, NOW)).toISOString()).toBe('2025-07-01T00:00:00.000Z');
  });
});

describe('selectSprintsForMetrics', () => {
  it('keeps started sprints inside the window, oldest first', () => {
    const selected = selectSprintsForMetrics(
      [sprint(3, '2026-10-12'), sprint(1, '2025-06-01'), sprint(2, '2026-02-02'), sprint(4, '2026-10-26')],
      Date.parse('2026-01-01T00:00:00.000Z'),
      NOW
    );
    expect(selected.map((item) => item.id)).toEqual([2, 3]);
  });
});

describe('needsRecompute', () => {
  const base = { endDate: '', facts: [], name: '', open: true, sprintId: 1, startDate: '' };

  it('recomputes missing and stale open sprints only', () => {
    expect(needsRecompute(undefined, NOW)).toBe(true);
    expect(needsRecompute({ ...base, computedAt: '2026-10-20T11:58:00.000Z', frozen: false }, NOW)).toBe(false);
    expect(needsRecompute({ ...base, computedAt: '2026-10-20T10:00:00.000Z', frozen: false }, NOW)).toBe(true);
    expect(needsRecompute({ ...base, computedAt: '2025-01-01T00:00:00.000Z', frozen: true }, NOW)).toBe(false);
  });
});

describe('sprint closed before its end date', () => {
  const END = Date.parse('2026-10-23T18:00:00.000Z');
  const closedAt = '2026-10-20T12:00:00.000Z';

  it('treats a record of a running sprint as stale once the tracker closed the sprint', () => {
    expect(closedSinceComputed({ open: true }, { archived: true, status: 'archived' })).toBe(true);
    expect(closedSinceComputed({ open: true }, { archived: false, status: 'released' })).toBe(true);
    expect(closedSinceComputed({ open: true }, { archived: false, status: 'in_progress' })).toBe(false);
    expect(closedSinceComputed({ open: false }, { archived: true, status: 'archived' })).toBe(false);
    expect(closedSinceComputed(undefined, { archived: true, status: 'archived' })).toBe(false);
  });

  it('ends the sprint when it was first seen closed and keeps that moment on recompute', () => {
    const running = { endDate: '2026-10-23T18:00:00.000Z', open: true };
    expect(resolveSprintEndMs({ endMs: END, finished: false, nowMs: NOW, previous: running })).toBe(END);
    expect(resolveSprintEndMs({ endMs: END, finished: true, nowMs: NOW, previous: running })).toBe(NOW);
    expect(resolveSprintEndMs({ endMs: END, finished: true, nowMs: NOW, previous: undefined })).toBe(NOW);
    const closed = { endDate: closedAt, open: false };
    const later = NOW + 3 * 60 * 60 * 1000;
    expect(resolveSprintEndMs({ endMs: END, finished: true, nowMs: later, previous: closed })).toBe(NOW);
    expect(resolveSprintEndMs({ endMs: END, finished: true, nowMs: END + 1000, previous: closed })).toBe(NOW);
  });

  it('keeps the planned end for a sprint closed on time or reopened', () => {
    expect(resolveSprintEndMs({ endMs: END, finished: true, nowMs: END + 5000, previous: undefined })).toBe(END);
    const closed = { endDate: closedAt, open: false };
    expect(resolveSprintEndMs({ endMs: END, finished: false, nowMs: NOW, previous: closed })).toBe(END);
  });
});
