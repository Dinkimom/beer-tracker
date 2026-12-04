import { describe, expect, it } from 'vitest';

import {
  BOARD_SCROLL_MEMORY_LIMIT,
  boardScrollFromScreen,
  boardScrollToScreen,
  recallBoardScroll,
  rememberBoardScroll,
} from './plannerBoardScrollMemory';

describe('plannerBoardScrollMemory', () => {
  it('remembers and recalls a sprint position', () => {
    const memory = rememberBoardScroll({}, 15, { left: 420, top: 80 }, 1000);
    expect(recallBoardScroll(memory, 15)).toEqual({ left: 420, top: 80 });
    expect(recallBoardScroll(memory, 16)).toBeNull();
  });

  it('overwrites the same sprint and keeps the others', () => {
    let memory = rememberBoardScroll({}, 1, { left: 10, top: 0 }, 1);
    memory = rememberBoardScroll(memory, 2, { left: 20, top: 0 }, 2);
    memory = rememberBoardScroll(memory, 1, { left: 30, top: 5 }, 3);
    expect(recallBoardScroll(memory, 1)).toEqual({ left: 30, top: 5 });
    expect(recallBoardScroll(memory, 2)).toEqual({ left: 20, top: 0 });
  });

  it('evicts the oldest sprints over the limit', () => {
    let memory = {};
    for (let id = 1; id <= BOARD_SCROLL_MEMORY_LIMIT + 5; id++) {
      memory = rememberBoardScroll(memory, id, { left: id, top: 0 }, id);
    }
    expect(Object.keys(memory)).toHaveLength(BOARD_SCROLL_MEMORY_LIMIT);
    expect(recallBoardScroll(memory, 1)).toBeNull();
    expect(recallBoardScroll(memory, BOARD_SCROLL_MEMORY_LIMIT + 5)).toEqual({ left: BOARD_SCROLL_MEMORY_LIMIT + 5, top: 0 });
  });

  it('ignores broken storage', () => {
    expect(recallBoardScroll(null, 1)).toBeNull();
    expect(recallBoardScroll('x', 1)).toBeNull();
    expect(recallBoardScroll({ 1: { left: 'a', top: 0, at: 1 } }, 1)).toBeNull();
    const memory = rememberBoardScroll({ 7: { broken: true } }, 1, { left: 1, top: 2 }, 5);
    expect(Object.keys(memory)).toEqual(['1']);
  });

  it('converts between screen px and board units', () => {
    expect(boardScrollFromScreen({ left: 300, top: 60 }, 0.75)).toEqual({ left: 400, top: 80 });
    expect(boardScrollToScreen({ left: 400, top: 80 }, 0.75)).toEqual({ left: 300, top: 60 });
  });
});
