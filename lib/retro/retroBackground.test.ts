import { describe, expect, it } from 'vitest';

import { setRetroBackground } from './retroBackground';
import { parseRetroBoard } from './retroBoardParse';
import { type RetroBoard, type RetroStore } from './retroBoardShared';

function storeWith(board: RetroBoard): RetroStore {
  return { version: 1, boards: { [String(board.sprintId)]: board } };
}

describe('setRetroBackground', () => {
  const plain: RetroBoard = { cards: [], columns: [], sprintId: 7 };

  it('sets the background of one sprint board only', () => {
    const other: RetroBoard = { cards: [], columns: [], sprintId: 8 };
    const store: RetroStore = { version: 1, boards: { '7': plain, '8': other } };
    const next = setRetroBackground(store, 7, 'ocean');
    expect(next.boards['7']?.background).toBe('ocean');
    expect(next.boards['8']).toBe(other);
  });

  it('removes the field when the default background is chosen', () => {
    const next = setRetroBackground(storeWith({ ...plain, background: 'ocean' }), 7, null);
    expect(next.boards['7']).toEqual(plain);
    expect('background' in (next.boards['7'] ?? {})).toBe(false);
  });

  it('returns the same store when nothing changes or the board is missing', () => {
    const store = storeWith({ ...plain, background: 'ocean' });
    expect(setRetroBackground(store, 7, 'ocean')).toBe(store);
    expect(setRetroBackground(storeWith(plain), 7, null)).toEqual(storeWith(plain));
    expect(setRetroBackground(store, 99, 'dusk')).toBe(store);
  });
});

describe('parseRetroBoard background', () => {
  it('keeps a known background and drops an unknown one', () => {
    expect(parseRetroBoard({ background: 'dusk', cards: [], columns: [] }, 7)?.background).toBe('dusk');
    const unknown = parseRetroBoard({ background: 'url(javascript:1)', cards: [], columns: [] }, 7);
    expect(unknown && 'background' in unknown).toBe(false);
  });
});
