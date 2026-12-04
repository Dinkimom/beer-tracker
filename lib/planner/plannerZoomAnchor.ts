/**
 * Событие на скролле доски сразу после смены `--planner-zoom`: шапка дней (она вне скролла) пересчитывает
 * ширину и сдвиг в том же кадре, что и сетка, иначе на кадр расходится с ней и дёргается.
 */
export const PLANNER_ZOOM_CHANGE_EVENT = 'planner-zoom-change';

/**
 * Событие на скролле доски в начале (`detail: true`) и в конце (`false`) жеста масштаба. Пока жест идёт,
 * содержимое скролла растянуто трансформацией и диапазон прокрутки не настоящий: шапка дней не верит ему
 * и ведёт полосу дней за прокруткой сама.
 */
export const PLANNER_ZOOM_GESTURE_EVENT = 'planner-zoom-gesture';

/** Масштаб, с которым нарисован элемент доски (`--planner-zoom` наследуется от рамки); вне доски — 1. */
export function readPlannerZoom(element: Element): number {
  return Number.parseFloat(getComputedStyle(element).getPropertyValue('--planner-zoom')) || 1;
}

interface Size {
  height: number;
  width: number;
}

interface ZoomAnchorInput {
  /** Размер содержимого скролла (scrollWidth/scrollHeight) при масштабе `from`, px экрана. */
  content: Size;
  /** Курсор относительно левого верхнего угла видимой области скролла, px экрана. */
  cursor: { x: number; y: number };
  from: number;
  /**
   * Часть верхнего отступа, которая растёт вместе с масштабом (шапка дней), px экрана при `from`.
   * Остальной отступ (панель управления) от масштаба не зависит.
   */
  scaledTopInset: number;
  scroll: { left: number; top: number };
  to: number;
  /** Верхний отступ над доской (панель и шапка дней поверх неё) при `from`, px экрана. */
  topInset: number;
  /** Видимая область скролла (clientWidth/clientHeight), px экрана. */
  viewport: Size;
}

interface ZoomAnchorResult {
  /** Прокрутка после масштаба: точка доски под курсором остаётся под ним, насколько скролл позволяет. */
  scroll: { left: number; top: number };
  /**
   * Насколько доска сместится относительно точного «под курсором», когда скролл упрётся в край (уменьшенная
   * доска уже окна), px экрана. Растяжение во время жеста сдвигается на столько же — иначе в конце жеста прыжок.
   */
  shift: { x: number; y: number };
  /**
   * Сдвиг липких элементов (колонка участников у левого края, закреплённые строки под шапкой) внутри растянутой
   * доски, px экрана до растяжения: растяжение вокруг курсора уводит их от края, а после масштаба они у края.
   */
  stuck: { x: number; y: number };
}

function clamp(value: number, max: number): number {
  return Math.min(Math.max(value, 0), Math.max(max, 0));
}

/**
 * Смена масштаба `from` → `to` вокруг курсора. Содержимое скролла масштабируется целиком, кроме верхнего
 * отступа под панель; шапка дней в нём растёт с масштабом.
 */
export function zoomAroundCursor(input: ZoomAnchorInput): ZoomAnchorResult {
  const { content, cursor, from, scaledTopInset, scroll, to, topInset, viewport } = input;
  const ratio = to / from;
  const topInsetAfter = topInset + scaledTopInset * (ratio - 1);
  const ideal = {
    left: (scroll.left + cursor.x) * ratio - cursor.x,
    top: (scroll.top + cursor.y - topInset) * ratio + topInsetAfter - cursor.y,
  };
  const next = {
    left: clamp(ideal.left, content.width * ratio - viewport.width),
    top: clamp(ideal.top, topInsetAfter + (content.height - topInset) * ratio - viewport.height),
  };
  const shift = { x: ideal.left - next.left, y: ideal.top - next.top };
  // Точка p при растяжении уходит в cursor + shift + ratio · (p − cursor); липкая должна прийти к краю.
  const stuck = {
    x: (cursor.x * (ratio - 1) - shift.x) / ratio,
    y: (topInsetAfter - shift.y - cursor.y * (1 - ratio)) / ratio - topInset,
  };
  return { scroll: next, shift, stuck };
}
