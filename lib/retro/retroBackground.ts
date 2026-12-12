import type { RetroBackground, RetroStore } from './retroBoardShared';

/** Ставит фон доски спринта; `null` возвращает обычный фон темы. Доски без записи не создаёт. */
export function setRetroBackground(
  store: RetroStore,
  sprintId: number,
  background: RetroBackground | null
): RetroStore {
  const board = store.boards[String(sprintId)];
  if (!board || (board.background ?? null) === background) return store;
  const { background: _previous, ...rest } = board;
  const next = background ? { ...rest, background } : rest;
  return { version: 1, boards: { ...store.boards, [String(sprintId)]: next } };
}
