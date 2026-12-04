/** Позиция прокрутки свимлейна в единицах доски (без масштаба): масштаб между визитами может смениться. */
interface BoardScrollPoint {
  left: number;
  top: number;
}

interface RememberedBoardScroll extends BoardScrollPoint {
  /** Когда запомнили (мс): по нему вытесняются самые старые спринты. */
  at: number;
}

/** Где остановился пользователь в каждом спринте; ключ — id спринта. */
type BoardScrollMemory = Record<string, RememberedBoardScroll>;

/** Столько спринтов помним, остальные вытесняются по давности — localStorage не растёт бесконечно. */
export const BOARD_SCROLL_MEMORY_LIMIT = 30;

function isRemembered(value: unknown): value is RememberedBoardScroll {
  if (!value || typeof value !== 'object') return false;
  const { at, left, top } = value as Record<string, unknown>;
  return [at, left, top].every((n) => typeof n === 'number' && Number.isFinite(n));
}

/** Позиция спринта или null, если её нет или запись испорчена. */
export function recallBoardScroll(memory: unknown, sprintId: number): BoardScrollPoint | null {
  if (!memory || typeof memory !== 'object') return null;
  const entry = (memory as Record<string, unknown>)[String(sprintId)];
  return isRemembered(entry) ? { left: entry.left, top: entry.top } : null;
}

/** Память с новой позицией спринта; испорченные записи и лишние старые спринты выбрасываются. */
export function rememberBoardScroll(
  memory: unknown,
  sprintId: number,
  point: BoardScrollPoint,
  now: number
): BoardScrollMemory {
  const entries = memory && typeof memory === 'object' ? Object.entries(memory as Record<string, unknown>) : [];
  const kept = entries
    .filter((entry): entry is [string, RememberedBoardScroll] => entry[0] !== String(sprintId) && isRemembered(entry[1]))
    .sort((a, b) => b[1].at - a[1].at)
    .slice(0, BOARD_SCROLL_MEMORY_LIMIT - 1);
  return Object.fromEntries([[String(sprintId), { ...point, at: now }], ...kept]);
}

/** Прокрутка в px экрана → единицы доски и обратно. */
export function boardScrollFromScreen(scroll: BoardScrollPoint, zoom: number): BoardScrollPoint {
  return { left: scroll.left / zoom, top: scroll.top / zoom };
}

export function boardScrollToScreen(point: BoardScrollPoint, zoom: number): BoardScrollPoint {
  return { left: point.left * zoom, top: point.top * zoom };
}
