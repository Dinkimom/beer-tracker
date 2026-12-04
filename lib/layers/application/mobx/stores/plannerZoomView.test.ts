import { describe, expect, it } from 'vitest';

import { PLANNER_ZOOM_MAX, PLANNER_ZOOM_MIN, PlannerZoomView } from './plannerZoomView';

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
});
