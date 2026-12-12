import {
  isAcceptableRetroImageDataUrl,
  RETRO_BACKGROUND_CUSTOM,
  type RetroBackground,
  type RetroBoard,
  type RetroStore,
} from './retroBoardShared';

function writeBackground(
  store: RetroStore,
  board: RetroBoard,
  next: Pick<RetroBoard, 'background' | 'backgroundImage'>
): RetroStore {
  const { background: _background, backgroundImage: _image, ...rest } = board;
  const updated: RetroBoard = {
    ...rest,
    ...(next.background ? { background: next.background } : {}),
    ...(next.backgroundImage ? { backgroundImage: next.backgroundImage } : {}),
  };
  return { version: 1, boards: { ...store.boards, [String(board.sprintId)]: updated } };
}

/**
 * Ставит фон доски спринта; `null` возвращает обычный фон темы. Доски без записи не создаёт.
 * «Своя картинка» выбирается, только если она загружена; загруженная остаётся при любом другом фоне.
 */
export function setRetroBackground(
  store: RetroStore,
  sprintId: number,
  background: RetroBackground | null
): RetroStore {
  const board = store.boards[String(sprintId)];
  if (!board || (board.background ?? null) === background) return store;
  if (background === RETRO_BACKGROUND_CUSTOM && !board.backgroundImage) return store;
  return writeBackground(store, board, {
    background: background ?? undefined,
    backgroundImage: board.backgroundImage,
  });
}

/** Загружает свою картинку и сразу ставит её фоном; прежняя загруженная заменяется. */
export function setRetroBackgroundImage(store: RetroStore, sprintId: number, dataUrl: string): RetroStore {
  const board = store.boards[String(sprintId)];
  if (!board || !isAcceptableRetroImageDataUrl(dataUrl)) return store;
  return writeBackground(store, board, { background: RETRO_BACKGROUND_CUSTOM, backgroundImage: dataUrl });
}

/** Удаляет свою картинку; если она была фоном — доска возвращается к обычному. */
export function removeRetroBackgroundImage(store: RetroStore, sprintId: number): RetroStore {
  const board = store.boards[String(sprintId)];
  if (!board?.backgroundImage) return store;
  const background = board.background === RETRO_BACKGROUND_CUSTOM ? undefined : board.background;
  return writeBackground(store, board, { background });
}
