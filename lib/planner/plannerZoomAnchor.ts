/**
 * Событие на скролле доски сразу после смены `--planner-zoom`: шапка дней (она вне скролла) пересчитывает
 * ширину и сдвиг в том же кадре, что и сетка, иначе на кадр расходится с ней и дёргается.
 */
export const PLANNER_ZOOM_CHANGE_EVENT = 'planner-zoom-change';

/** Масштаб, с которым нарисован элемент доски (`--planner-zoom` наследуется от рамки); вне доски — 1. */
export function readPlannerZoom(element: Element): number {
  return Number.parseFloat(getComputedStyle(element).getPropertyValue('--planner-zoom')) || 1;
}

interface ZoomAnchorInput {
  /** Курсор относительно левого верхнего угла видимой области скролла, px экрана. */
  cursor: { x: number; y: number };
  from: number;
  scroll: { left: number; top: number };
  to: number;
  /** Отступ сверху, который при масштабе не меняется (шапка поверх доски), px экрана. */
  topInset: number;
}

/**
 * Прокрутка после смены масштаба `from` → `to`, при которой точка доски под курсором остаётся под ним.
 * Содержимое скролла масштабируется целиком, кроме верхнего отступа под шапку.
 */
export function scrollAfterZoom({ cursor, from, scroll, to, topInset }: ZoomAnchorInput): { left: number; top: number } {
  const boardX = (scroll.left + cursor.x) / from;
  const boardY = (scroll.top + cursor.y - topInset) / from;
  return {
    left: Math.max(0, boardX * to - cursor.x),
    top: Math.max(0, boardY * to + topInset - cursor.y),
  };
}
