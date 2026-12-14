import { describe, expect, it } from 'vitest';

import { comparePendingOrder, type PendingOrderKey } from './AgentPendingNavigator';

describe('comparePendingOrder', () => {
  it('walks people top to bottom, left to right inside a row, and puts sidebar items last', () => {
    const keys: Record<string, PendingOrderKey> = {
      goal: { lane: null, left: 0, top: 0 },
      guidoLate: { lane: 0, left: 300, top: 10 },
      guidoNote: { lane: 0, left: 120, top: 90 },
      linus: { lane: 2, left: 0, top: 500 },
      john: { lane: 1, left: 600, top: 300 },
    };
    const order = Object.entries(keys)
      .sort(([, a], [, b]) => comparePendingOrder(a, b))
      .map(([name]) => name);
    expect(order).toEqual(['guidoNote', 'guidoLate', 'john', 'linus', 'goal']);
  });

  it('breaks a tie on the left edge by the row layer', () => {
    expect(comparePendingOrder({ lane: 0, left: 10, top: 80 }, { lane: 0, left: 10, top: 20 })).toBeGreaterThan(0);
  });
});
