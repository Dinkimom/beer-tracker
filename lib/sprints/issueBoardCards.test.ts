import { beforeEach, describe, expect, it, vi } from 'vitest';

import { apiCache } from '@/lib/cache';

import { closedSprintIdsOf } from './issueBoardCards';

vi.mock('@/lib/env', () => ({ getRedisUrl: () => undefined }));
vi.mock('./taskPositionsRepository', () => ({ deleteTaskPosition: vi.fn() }));
vi.mock('./taskLinksRepository', () => ({ deleteTaskLinksForTask: vi.fn() }));

/** Спринты 1 и 2 закрыты, 3 идёт. */
const STATUS: Record<number, string> = { 1: 'archived', 2: 'released', 3: 'in_progress' };

function tracker(organizationId = 'org-cards') {
  return {
    getSprint: vi.fn((sprintId: number) => Promise.resolve({ status: STATUS[sprintId] } as never)),
    organizationId,
  };
}

describe('closedSprintIdsOf', () => {
  beforeEach(() => {
    for (const sprintId of [1, 2, 3]) {
      apiCache.delete(`sprint-closed:org-cards:${sprintId}`);
      apiCache.delete(`sprint-closed:org-other:${sprintId}`);
    }
  });

  it('закрытый спринт второй раз у трекера не спрашивает, открытый — спрашивает каждый раз', async () => {
    const issueTracker = tracker();
    const first = await closedSprintIdsOf(issueTracker, [1, 3]);
    const second = await closedSprintIdsOf(issueTracker, [1, 3]);

    expect([...first]).toEqual([1]);
    expect([...second]).toEqual([1]);
    expect(issueTracker.getSprint.mock.calls.map(([sprintId]) => sprintId)).toEqual([1, 3, 3]);
  });

  it('память о закрытом спринте — своя у каждой организации', async () => {
    await closedSprintIdsOf(tracker(), [1]);
    const other = tracker('org-other');
    await closedSprintIdsOf(other, [1]);

    expect(other.getSprint).toHaveBeenCalledTimes(1);
  });

  it('спринт, статус которого трекер не отдал, считается закрытым, но не запоминается', async () => {
    const issueTracker = tracker();
    issueTracker.getSprint.mockRejectedValueOnce(new Error('timeout'));

    expect([...(await closedSprintIdsOf(issueTracker, [3]))]).toEqual([3]);
    expect([...(await closedSprintIdsOf(issueTracker, [3]))]).toEqual([]);
  });
});
