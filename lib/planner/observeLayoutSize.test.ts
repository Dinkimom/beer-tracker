import { describe, expect, it, vi } from 'vitest';

import { observeLayoutSize } from './observeLayoutSize';

type Callback = (entries: Array<{ contentRect: { height: number; width: number }; target: Element }>) => void;

let deliver: Callback = () => {};
const observed = new Set<Element>();

vi.stubGlobal(
  'ResizeObserver',
  class {
    constructor(callback: Callback) {
      deliver = callback;
    }
    observe(element: Element) {
      observed.add(element);
    }
    unobserve(element: Element) {
      observed.delete(element);
    }
  }
);

function element(): Element {
  return {} as Element;
}

function report(target: Element, width: number, height: number): void {
  deliver([{ contentRect: { height, width }, target }]);
}

describe('observeLayoutSize', () => {
  it('зовёт на первый отчёт и на настоящую смену размера', () => {
    const el = element();
    const onResize = vi.fn();
    observeLayoutSize(el, onResize);
    report(el, 200, 50);
    report(el, 260, 50);
    expect(onResize.mock.calls).toEqual([[{ height: 50, width: 200 }], [{ height: 50, width: 260 }]]);
  });

  it('не зовёт на доли пикселя после смены масштаба доски', () => {
    const el = element();
    const onResize = vi.fn();
    observeLayoutSize(el, onResize);
    report(el, 593, 16);
    report(el, 593.2, 16.1);
    report(el, 592.8, 15.9);
    expect(onResize).toHaveBeenCalledTimes(1);
  });

  it('копит мелкие сдвиги: считает от размера, при котором звали последний раз', () => {
    const el = element();
    const onResize = vi.fn();
    observeLayoutSize(el, onResize);
    report(el, 100, 20);
    report(el, 100.3, 20);
    report(el, 100.6, 20);
    expect(onResize).toHaveBeenCalledTimes(2);
  });

  it('один наблюдатель на все элементы: отчёт приходит только подписчикам своего элемента', () => {
    const first = element();
    const second = element();
    const onFirst = vi.fn();
    const onSecond = vi.fn();
    observeLayoutSize(first, onFirst);
    observeLayoutSize(second, onSecond);
    report(second, 10, 10);
    expect(onFirst).not.toHaveBeenCalled();
    expect(onSecond).toHaveBeenCalledTimes(1);
  });

  it('отписка последнего подписчика снимает наблюдение, остальные подписчики остаются', () => {
    const el = element();
    const keep = vi.fn();
    const stopKeep = observeLayoutSize(el, keep);
    const stopOther = observeLayoutSize(el, vi.fn());
    stopOther();
    expect(observed.has(el)).toBe(true);
    report(el, 5, 5);
    expect(keep).toHaveBeenCalledTimes(1);
    stopKeep();
    expect(observed.has(el)).toBe(false);
  });
});
