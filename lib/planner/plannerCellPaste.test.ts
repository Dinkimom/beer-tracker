import { describe, expect, it } from 'vitest';

import { clampPlannerPasteStartCell, resolvePlannerCellPaste } from './plannerCellPaste';

const VIDEO = 'https://youtu.be/dQw4w9WgXcQ';

describe('resolvePlannerCellPaste', () => {
  it('turns a video link into a video card even when a note was copied', () => {
    const paste = resolvePlannerCellPaste({ copiedNoteText: 'note', hasImage: true, text: VIDEO });
    expect(paste).toMatchObject({ kind: 'video', link: { provider: 'youtube', url: VIDEO } });
  });

  it('pastes the copied note while the clipboard still holds its text', () => {
    expect(
      resolvePlannerCellPaste({ copiedNoteText: 'line 1\nline 2', hasImage: false, text: 'line 1\r\nline 2 ' })
    ).toEqual({ kind: 'copiedNote' });
  });

  it('pastes the copied note when the clipboard has no text, even with an image left in it', () => {
    expect(resolvePlannerCellPaste({ copiedNoteText: 'note', hasImage: true, text: '' })).toEqual({
      kind: 'copiedNote',
    });
  });

  it('drops the copied note once other text is in the clipboard', () => {
    expect(resolvePlannerCellPaste({ copiedNoteText: 'note', hasImage: false, text: 'other' })).toEqual({
      kind: 'textNote',
      text: 'other',
    });
    expect(resolvePlannerCellPaste({ copiedNoteText: 'note', hasImage: true, text: 'other' })).toEqual({
      kind: 'image',
    });
  });

  it('pastes an image as a photo and plain text as a new note', () => {
    expect(resolvePlannerCellPaste({ copiedNoteText: null, hasImage: true, text: '' })).toEqual({
      kind: 'image',
    });
    expect(resolvePlannerCellPaste({ copiedNoteText: null, hasImage: false, text: '  hello ' })).toEqual({
      kind: 'textNote',
      text: 'hello',
    });
  });

  it('ignores an empty clipboard', () => {
    expect(resolvePlannerCellPaste({ copiedNoteText: null, hasImage: false, text: ' \n' })).toBeNull();
  });
});

describe('clampPlannerPasteStartCell', () => {
  it('keeps the cell when the card fits and shifts it left at the sprint end', () => {
    expect(clampPlannerPasteStartCell(3, 2, 30)).toBe(3);
    expect(clampPlannerPasteStartCell(29, 2, 30)).toBe(28);
    expect(clampPlannerPasteStartCell(5, 40, 30)).toBe(0);
  });
});
