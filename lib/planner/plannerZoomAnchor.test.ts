import { describe, expect, it } from 'vitest';

import { zoomAroundCursor } from './plannerZoomAnchor';

const big = { height: 5000, width: 8000 };
const viewport = { height: 800, width: 1200 };

describe('zoomAroundCursor', () => {
  it('keeps the board point under the cursor', () => {
    const scroll = { left: 300, top: 120 };
    const cursor = { x: 400, y: 250 };
    const topInset = 80;
    const from = 1;
    const to = 0.75;
    const next = zoomAroundCursor({ content: big, cursor, from, scaledTopInset: 0, scroll, to, topInset, viewport });
    const before = { x: (scroll.left + cursor.x) / from, y: (scroll.top + cursor.y - topInset) / from };
    const after = { x: (next.scroll.left + cursor.x) / to, y: (next.scroll.top + cursor.y - topInset) / to };
    expect(after.x).toBeCloseTo(before.x, 6);
    expect(after.y).toBeCloseTo(before.y, 6);
    expect(next.shift).toEqual({ x: 0, y: 0 });
  });

  it('compensates the days header growing with the zoom', () => {
    // Шапка 41 px при 100% → 82 px при 200%: доска под ней опускается на 41 px, прокрутка — тоже.
    const base = { content: big, cursor: { x: 400, y: 300 }, from: 1, scroll: { left: 500, top: 500 }, to: 2, topInset: 100, viewport };
    const plain = zoomAroundCursor({ ...base, scaledTopInset: 0 });
    const withHeader = zoomAroundCursor({ ...base, scaledTopInset: 41 });
    expect(withHeader.scroll.top - plain.scroll.top).toBeCloseTo(41, 6);
  });

  it('clamps to the scroll range and reports the shift', () => {
    // Доска 1500 px при 100% → 750 px при 50%: уже окна, прокручивать некуда.
    const next = zoomAroundCursor({
      content: { height: 600, width: 1500 },
      cursor: { x: 600, y: 300 },
      from: 1,
      scaledTopInset: 0,
      scroll: { left: 300, top: 0 },
      to: 0.5,
      topInset: 0,
      viewport,
    });
    expect(next.scroll).toEqual({ left: 0, top: 0 });
    // Точно «под курсором» было бы (300 + 600) * 0.5 - 600 = -150: доска встаёт на 150 px левее.
    expect(next.shift.x).toBeCloseTo(-150, 6);
    expect(next.shift.y).toBeCloseTo(-150, 6);
  });

  it('brings stuck elements back to the board edges', () => {
    const cursor = { x: 600, y: 400 };
    const topInset = 120;
    const scaledTopInset = 41;
    const ratio = 1.5;
    const { shift, stuck } = zoomAroundCursor({
      content: big,
      cursor,
      from: 1,
      scaledTopInset,
      scroll: { left: 700, top: 300 },
      to: ratio,
      topInset,
      viewport,
    });
    const stretch = (p: number, c: number, s: number) => c + s + ratio * (p - c);
    // Колонка участников у левого края, закреплённая строка — сразу под выросшей шапкой.
    expect(stretch(0 + stuck.x, cursor.x, shift.x)).toBeCloseTo(0, 6);
    expect(stretch(topInset + stuck.y, cursor.y, shift.y)).toBeCloseTo(topInset + scaledTopInset * (ratio - 1), 6);
  });

  it('is identity when the zoom does not change', () => {
    const next = zoomAroundCursor({
      content: big,
      cursor: { x: 200, y: 300 },
      from: 0.8,
      scaledTopInset: 33,
      scroll: { left: 150, top: 40 },
      to: 0.8,
      topInset: 90,
      viewport,
    });
    expect(next.scroll.left).toBeCloseTo(150, 6);
    expect(next.scroll.top).toBeCloseTo(40, 6);
    expect(next.stuck.x).toBeCloseTo(0, 6);
    expect(next.stuck.y).toBeCloseTo(0, 6);
  });
});
