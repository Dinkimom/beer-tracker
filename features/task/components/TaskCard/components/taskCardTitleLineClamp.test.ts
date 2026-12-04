/** @vitest-environment jsdom */

import { describe, expect, it } from 'vitest';

import { getTaskCardCursorClass, getTaskCardPaddingClasses } from '../taskCardLayoutHelpers';

import { resolveTaskCardBodyStackClass } from './taskCardBodyLayoutHelpers';
import {
  doesTaskCardTitleLineCountOverflow,
  fitTaskCardTitleLineCounts,
  resolveSwimlaneDisplayModes,
  resolveTaskCardSwimlaneContentWrapperClass,
  resolveTaskCardTitleMaxLinesFallback,
  resolveTaskCardTitleProbeMaxLines,
} from './taskCardContentHelpers';

describe('doesTaskCardTitleLineCountOverflow', () => {
  it('treats a box taller than the wrapper minus descender reserve as overflow', () => {
    expect(
      doesTaskCardTitleLineCountOverflow({
        availableHeight: 40,
        descenderReservePx: 2,
        measuredBoxHeight: 39,
        measuredScrollHeight: 40,
      })
    ).toBe(true);
  });

  it('fits when the measured box stays within the reserved height', () => {
    expect(
      doesTaskCardTitleLineCountOverflow({
        availableHeight: 40,
        descenderReservePx: 2,
        measuredBoxHeight: 38,
        measuredScrollHeight: 40,
      })
    ).toBe(false);
  });
});

/** Название в `textLines` строк по 12px в обёртке высотой `height`: высота — столько строк, сколько пускает clamp. */
function titleCard(textLines: number, height: number) {
  const wrapperEl = document.createElement('div');
  const textEl = document.createElement('div');
  textEl.style.display = '-webkit-box';
  textEl.style.lineHeight = '12px';
  wrapperEl.appendChild(textEl);
  Object.defineProperty(wrapperEl, 'clientHeight', { configurable: true, value: height });
  Object.defineProperty(wrapperEl, 'scrollHeight', { configurable: true, value: height });
  textEl.getBoundingClientRect = () => {
    const lines = Math.min(textLines, Number(textEl.style.webkitLineClamp) || textLines);
    return { height: lines * 12 } as DOMRect;
  };
  return { textEl, wrapperEl };
}

describe('fitTaskCardTitleLineCounts', () => {
  it('у каждой карточки — наибольшее число строк, которое влезает', () => {
    const cards = [titleCard(10, 50), titleCard(2, 50), titleCard(10, 26)];
    // 50px − 2px запаса под выносные элементы = 4 строки по 12; короткое название — все его строки.
    expect(fitTaskCardTitleLineCounts(cards)).toEqual([4, 6, 2]);
  });

  it('возвращает clamp, который стоял до замера', () => {
    const card = titleCard(10, 50);
    card.textEl.style.webkitLineClamp = '3';
    fitTaskCardTitleLineCounts([card]);
    expect(card.textEl.style.webkitLineClamp).toBe('3');
  });

  it('редактор названия и карточку без высоты не меряет', () => {
    const editor = { textEl: document.createElement('textarea'), wrapperEl: document.createElement('div') };
    const flat = titleCard(3, 0);
    expect(fitTaskCardTitleLineCounts([editor, flat])).toEqual([null, null]);
  });
});

describe('resolveTaskCardTitleProbeMaxLines', () => {
  it('probes one extra line above the height estimate, capped', () => {
    expect(resolveTaskCardTitleProbeMaxLines(50, 12)).toBe(6);
    expect(resolveTaskCardTitleProbeMaxLines(200, 12)).toBe(18);
    expect(resolveTaskCardTitleProbeMaxLines(2000, 12)).toBe(64);
  });

  it('falls back to the probe cap when line height is unknown', () => {
    expect(resolveTaskCardTitleProbeMaxLines(50, Number.NaN)).toBe(64);
  });
});

describe('resolveTaskCardTitleMaxLinesFallback', () => {
  it('starts one-timeslot cards with more title lines than regular cards', () => {
    expect(resolveTaskCardTitleMaxLinesFallback(false)).toBe(3);
    expect(resolveTaskCardTitleMaxLinesFallback(true)).toBe(5);
  });
});

describe('resolveSwimlaneDisplayModes', () => {
  it('keeps the compact title size on cards shorter than four timeslots', () => {
    expect(resolveSwimlaneDisplayModes(3).textSize).toBe('text-[10px]');
  });

  it('uses the larger title size on cards that are actually four timeslots or wider', () => {
    expect(resolveSwimlaneDisplayModes(4).textSize).toBe('text-xs');
  });
});

describe('getTaskCardPaddingClasses', () => {
  it('uses equal top and bottom padding on compact swimlane cards', () => {
    expect(getTaskCardPaddingClasses(true, true, true)).toContain('py-2');
    expect(getTaskCardPaddingClasses(false, true, true)).toContain('py-2');
  });
});

describe('resolveTaskCardBodyStackClass', () => {
  it('stacks swimlane parent, title and meta with a shared gap', () => {
    expect(resolveTaskCardBodyStackClass('swimlane')).toContain('flex-col');
    expect(resolveTaskCardBodyStackClass('swimlane')).toContain('gap-1');
  });
});

describe('resolveTaskCardSwimlaneContentWrapperClass', () => {
  it('vertically centers the key and title when a parent row is present', () => {
    expect(
      resolveTaskCardSwimlaneContentWrapperClass({ centerTitle: true, isCommentCard: false })
    ).toContain('justify-center');
  });

  it('starts the title from the top when there is no parent row', () => {
    expect(
      resolveTaskCardSwimlaneContentWrapperClass({ centerTitle: false, isCommentCard: false })
    ).toContain('justify-start');
    expect(
      resolveTaskCardSwimlaneContentWrapperClass({ centerTitle: false, isCommentCard: false })
    ).not.toContain('justify-center');
  });

  it('does not force sticky-note comments into a centered column', () => {
    expect(
      resolveTaskCardSwimlaneContentWrapperClass({ centerTitle: true, isCommentCard: true })
    ).not.toContain('justify-center');
  });

  it('keeps sticky-note content full height so reactions do not shift the text', () => {
    expect(
      resolveTaskCardSwimlaneContentWrapperClass({
        centerTitle: true,
        isCommentCard: true,
      })
    ).toContain('h-full');
  });
});

describe('getTaskCardCursorClass', () => {
  it('uses not-allowed when the card is locked and idle', () => {
    expect(getTaskCardCursorClass(false, false, true)).toBe('cursor-not-allowed');
  });

  it('keeps grab and resize cursors over the locked cursor during own gestures', () => {
    expect(getTaskCardCursorClass(true, false, true)).toBe('cursor-grabbing');
    expect(getTaskCardCursorClass(false, true, true)).toBe('cursor-ew-resize');
  });

  it('uses pointer/default cursors in link mode instead of grab', () => {
    expect(getTaskCardCursorClass(false, false, false, { linkMode: 'target', linkingActive: true })).toBe(
      'cursor-pointer'
    );
    expect(getTaskCardCursorClass(false, false, false, { linkMode: 'source', linkingActive: true })).toBe(
      'cursor-default'
    );
    expect(getTaskCardCursorClass(false, false, false, { linkingActive: true })).toBe('cursor-default');
  });
});
