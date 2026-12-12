import { describe, expect, it } from 'vitest';

import { removeRetroBackgroundImage, setRetroBackground, setRetroBackgroundImage } from './retroBackground';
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

const IMAGE = 'data:image/jpeg;base64,AAAA';

describe('custom background image', () => {
  const plain: RetroBoard = { cards: [], columns: [], sprintId: 7 };

  it('uploads an image and makes it the background', () => {
    const next = setRetroBackgroundImage(storeWith({ ...plain, background: 'ocean' }), 7, IMAGE);
    expect(next.boards['7']).toEqual({ ...plain, background: 'custom', backgroundImage: IMAGE });
  });

  it('rejects a value that is not an image data URL', () => {
    const store = storeWith(plain);
    expect(setRetroBackgroundImage(store, 7, 'https://example.com/a.png')).toBe(store);
  });

  it('keeps the uploaded image when another background is chosen and lets it be chosen again', () => {
    const uploaded = setRetroBackgroundImage(storeWith(plain), 7, IMAGE);
    const photo = setRetroBackground(uploaded, 7, 'lake');
    expect(photo.boards['7']).toEqual({ ...plain, background: 'lake', backgroundImage: IMAGE });
    expect(setRetroBackground(photo, 7, 'custom').boards['7']?.background).toBe('custom');
  });

  it('does not select the custom background without an uploaded image', () => {
    const store = storeWith(plain);
    expect(setRetroBackground(store, 7, 'custom')).toBe(store);
  });

  it('removing the image resets the board only when the image was its background', () => {
    const custom = storeWith({ ...plain, background: 'custom', backgroundImage: IMAGE });
    expect(removeRetroBackgroundImage(custom, 7).boards['7']).toEqual(plain);
    const photo = storeWith({ ...plain, background: 'lake', backgroundImage: IMAGE });
    expect(removeRetroBackgroundImage(photo, 7).boards['7']).toEqual({ ...plain, background: 'lake' });
    expect(removeRetroBackgroundImage(storeWith(plain), 7)).toEqual(storeWith(plain));
  });

  it('parsing drops the custom background when its image is missing or invalid', () => {
    const raw = { background: 'custom', backgroundImage: 'javascript:alert(1)', cards: [], columns: [] };
    const dropped = parseRetroBoard(raw, 7);
    expect(dropped && ('background' in dropped || 'backgroundImage' in dropped)).toBe(false);
    expect(parseRetroBoard({ ...raw, backgroundImage: IMAGE }, 7)).toMatchObject({
      background: 'custom',
      backgroundImage: IMAGE,
    });
  });
});
