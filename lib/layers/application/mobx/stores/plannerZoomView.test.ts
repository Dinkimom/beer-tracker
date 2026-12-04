import { describe, expect, it } from 'vitest';

import { PLANNER_ZOOM_MAX, PLANNER_ZOOM_MIN, PlannerZoomView, resolvePlannerZoomShortcut } from './plannerZoomView';

describe('PlannerZoomView', () => {
  it('starts at 100% and is not zoomed', () => {
    const zoom = new PlannerZoomView();
    expect(zoom.value).toBe(1);
    expect(zoom.percent).toBe(100);
    expect(zoom.isZoomed).toBe(false);
  });

  it('wheel up zooms in, wheel down zooms out, smoothly', () => {
    const zoom = new PlannerZoomView();
    zoom.zoomByWheel(-100);
    expect(zoom.value).toBeGreaterThan(1);
    const afterIn = zoom.value;
    zoom.zoomByWheel(100);
    expect(zoom.value).toBeCloseTo(1, 10);
    zoom.zoomByWheel(4);
    expect(zoom.value).toBeLessThan(afterIn);
    expect(zoom.value).toBeGreaterThan(0.99);
  });

  it('pinch scale multiplies the zoom (Safari gesture events)', () => {
    const zoom = new PlannerZoomView();
    zoom.zoomBy(0.8);
    zoom.zoomBy(0.9);
    expect(zoom.value).toBeCloseTo(0.72, 10);
    zoom.zoomBy(0.1);
    expect(zoom.value).toBe(PLANNER_ZOOM_MIN);
  });

  it('clamps to the min and max', () => {
    const zoom = new PlannerZoomView();
    zoom.zoomByWheel(10_000);
    expect(zoom.value).toBe(PLANNER_ZOOM_MIN);
    zoom.zoomByWheel(-10_000);
    expect(zoom.value).toBe(PLANNER_ZOOM_MAX);
    zoom.setValue(Number.NaN);
    expect(zoom.value).toBe(1);
  });

  it('acts on the board only while the view supports it', () => {
    const zoom = new PlannerZoomView();
    zoom.setValue(0.8);
    expect(zoom.effective).toBe(1);
    expect(zoom.isZoomed).toBe(false);
    zoom.setAvailable(true);
    expect(zoom.effective).toBe(0.8);
    expect(zoom.isZoomed).toBe(true);
  });

  it('reset returns to 100%', () => {
    const zoom = new PlannerZoomView();
    zoom.setAvailable(true);
    zoom.setValue(0.73);
    expect(zoom.isZoomed).toBe(true);
    expect(zoom.percent).toBe(73);
    zoom.reset();
    expect(zoom.value).toBe(1);
    expect(zoom.isZoomed).toBe(false);
  });

  it('buttons step to the next preset level from any zoom', () => {
    const zoom = new PlannerZoomView();
    expect(zoom.stepTarget('in')).toBe(1.1);
    expect(zoom.stepTarget('out')).toBe(0.9);
    zoom.setValue(0.84);
    expect(zoom.stepTarget('in')).toBe(0.9);
    expect(zoom.stepTarget('out')).toBe(0.75);
    // Почти на ступени (колесо) — следующая ступень, а не та же.
    zoom.setValue(1.0999);
    expect(zoom.stepTarget('in')).toBe(1.25);
  });

  it('stops the buttons at the limits', () => {
    const zoom = new PlannerZoomView();
    zoom.setValue(PLANNER_ZOOM_MAX);
    expect(zoom.canZoomIn).toBe(false);
    expect(zoom.canZoomOut).toBe(true);
    expect(zoom.stepTarget('in')).toBe(PLANNER_ZOOM_MAX);
    zoom.setValue(PLANNER_ZOOM_MIN);
    expect(zoom.canZoomOut).toBe(false);
    expect(zoom.stepTarget('out')).toBe(PLANNER_ZOOM_MIN);
  });

  it('maps ⌘/Ctrl + = / − / 0 to zoom in, out and reset in any layout', () => {
    const key = (code: string, k: string, mods: Partial<Record<'altKey' | 'ctrlKey' | 'metaKey', boolean>> = { metaKey: true }) =>
      resolvePlannerZoomShortcut({ altKey: false, code, ctrlKey: false, key: k, metaKey: false, ...mods });
    expect(key('Equal', '=')).toBe('in');
    expect(key('Equal', '+', { ctrlKey: true })).toBe('in');
    expect(key('NumpadSubtract', '-')).toBe('out');
    expect(key('Minus', '-')).toBe('out');
    expect(key('Digit0', '0')).toBe('reset');
    // Другая раскладка: место клавиши то же.
    expect(key('Equal', 'ъ')).toBe('in');
    expect(key('Equal', '=', {})).toBeNull();
    expect(key('Equal', '=', { altKey: true, metaKey: true })).toBeNull();
    expect(key('KeyZ', 'z')).toBeNull();
  });
});
