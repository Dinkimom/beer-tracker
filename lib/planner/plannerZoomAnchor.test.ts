import { describe, expect, it } from 'vitest';

import { scrollAfterZoom } from './plannerZoomAnchor';

describe('scrollAfterZoom', () => {
  it('keeps the board point under the cursor', () => {
    const scroll = { left: 300, top: 120 };
    const cursor = { x: 400, y: 250 };
    const topInset = 80;
    const from = 1;
    const to = 0.75;
    const next = scrollAfterZoom({ cursor, from, scroll, to, topInset });
    const before = { x: (scroll.left + cursor.x) / from, y: (scroll.top + cursor.y - topInset) / from };
    const after = { x: (next.left + cursor.x) / to, y: (next.top + cursor.y - topInset) / to };
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);
  });

  it('does not scroll before the start of the board', () => {
    expect(scrollAfterZoom({ cursor: { x: 10, y: 10 }, from: 1, scroll: { left: 0, top: 0 }, to: 0.5, topInset: 0 }))
      .toEqual({ left: 0, top: 0 });
  });

  it('is identity when the zoom does not change', () => {
    const next = scrollAfterZoom({ cursor: { x: 200, y: 300 }, from: 0.8, scroll: { left: 150, top: 40 }, to: 0.8, topInset: 90 });
    expect(next.left).toBeCloseTo(150, 6);
    expect(next.top).toBeCloseTo(40, 6);
  });
});
