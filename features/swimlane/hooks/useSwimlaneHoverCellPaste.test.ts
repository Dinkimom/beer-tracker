import { describe, expect, it, vi } from 'vitest';

import { applySwimlaneCellPaste, swimlaneCellIndexAtClientX } from './useSwimlaneHoverCellPaste';

vi.mock('@/features/comments/utils/stickyNoteSaveMotion', () => ({ playStickyNoteSaveMotion: vi.fn() }));

const IMAGE = new File([new Uint8Array(8)], 'photo.png', { type: 'image/png' });

function clipboard(input: { image?: File; text?: string }): DataTransfer {
  return {
    files: [],
    getData: (type: string) => (type === 'text/plain' ? (input.text ?? '') : ''),
    items: input.image ? [{ getAsFile: () => input.image, kind: 'file', type: input.image.type }] : [],
  } as unknown as DataTransfer;
}

function paste(overrides: Partial<Parameters<typeof applySwimlaneCellPaste>[0]>) {
  const onCommentCreate = vi.fn();
  const onCreateTaskInCell = vi.fn();
  const applied = applySwimlaneCellPaste({
    assigneeId: 'dev-1',
    cellIndex: 4,
    clipboardData: clipboard({}),
    imagesVisible: true,
    noteClipboard: null,
    notesVisible: true,
    onCommentCreate,
    onCreateTaskInCell,
    stickyNoteColor: 'pink',
    timelineTotalParts: 30,
    ...overrides,
  });
  return { applied, onCommentCreate, onCreateTaskInCell };
}

describe('swimlaneCellIndexAtClientX', () => {
  it('maps the pointer to a timeline cell', () => {
    const rect = { left: 100, width: 300 };
    expect(swimlaneCellIndexAtClientX(rect, 100, 30)).toBe(0);
    expect(swimlaneCellIndexAtClientX(rect, 145, 30)).toBe(4);
    expect(swimlaneCellIndexAtClientX(rect, 399, 30)).toBe(29);
  });

  it('returns null outside the row', () => {
    const rect = { left: 100, width: 300 };
    expect(swimlaneCellIndexAtClientX(rect, 99, 30)).toBeNull();
    expect(swimlaneCellIndexAtClientX(rect, 400, 30)).toBeNull();
    expect(swimlaneCellIndexAtClientX({ left: 0, width: 0 }, 10, 30)).toBeNull();
  });
});

describe('applySwimlaneCellPaste', () => {
  it('opens a photo draft for an image in the clipboard', () => {
    const { applied, onCreateTaskInCell } = paste({ clipboardData: clipboard({ image: IMAGE }) });
    expect(applied).toBe(true);
    expect(onCreateTaskInCell).toHaveBeenCalledWith({ assigneeId: 'dev-1', day: 1, imageFile: IMAGE, part: 1 });
  });

  it('does nothing for an empty clipboard', () => {
    const { applied, onCommentCreate, onCreateTaskInCell } = paste({});
    expect(applied).toBe(false);
    expect(onCommentCreate).not.toHaveBeenCalled();
    expect(onCreateTaskInCell).not.toHaveBeenCalled();
  });

  it('pastes the copied note with its colour and size', () => {
    const { applied, onCommentCreate, onCreateTaskInCell } = paste({
      clipboardData: clipboard({ image: IMAGE, text: 'Copied' }),
      noteClipboard: { color: 'green', height: 3, text: 'Copied', width: 4 },
    });
    expect(applied).toBe(true);
    expect(onCreateTaskInCell).not.toHaveBeenCalled();
    expect(onCommentCreate).toHaveBeenCalledWith(
      expect.objectContaining({ assigneeId: 'dev-1', color: 'green', day: 1, height: 3, part: 1, text: 'Copied', width: 4 })
    );
  });

  it('turns plain text into a new note of the current sticky colour', () => {
    const { applied, onCommentCreate } = paste({ clipboardData: clipboard({ text: 'Позвонить в банк' }) });
    expect(applied).toBe(true);
    expect(onCommentCreate).toHaveBeenCalledWith(
      expect.objectContaining({ color: 'pink', height: 2, text: 'Позвонить в банк', width: 2 })
    );
    expect(onCommentCreate.mock.calls[0]?.[0].kind).toBeUndefined();
  });

  it('turns a video link into a video card', () => {
    const url = 'https://youtu.be/dQw4w9WgXcQ';
    const { applied, onCommentCreate } = paste({
      clipboardData: clipboard({ text: url }),
      noteClipboard: { color: 'green', height: 3, text: 'Copied', width: 4 },
    });
    expect(applied).toBe(true);
    expect(onCommentCreate).toHaveBeenCalledWith(
      expect.objectContaining({ day: 1, height: 3, kind: 'image', part: 1, text: '', videoUrl: url, width: 3 })
    );
  });

  it('shifts a card pasted at the sprint end so that it fits', () => {
    const { onCommentCreate } = paste({
      cellIndex: 29,
      clipboardData: clipboard({ text: 'https://youtu.be/dQw4w9WgXcQ' }),
    });
    expect(onCommentCreate).toHaveBeenCalledWith(expect.objectContaining({ day: 9, part: 0 }));
  });

  it('respects hidden layers and missing file storage', () => {
    expect(paste({ clipboardData: clipboard({ text: 'note' }), notesVisible: false }).applied).toBe(false);
    expect(
      paste({ clipboardData: clipboard({ text: 'https://youtu.be/dQw4w9WgXcQ' }), imagesVisible: false }).applied
    ).toBe(false);
    expect(paste({ clipboardData: clipboard({ image: IMAGE }), onCreateTaskInCell: undefined }).applied).toBe(false);
  });
});
