import { describe, expect, it } from 'vitest';

import {
  getDiagramCardEmptySlotClass,
  getDiagramCardWellClass,
  getPhotoCardCaptionClass,
  getPhotoCardDashedGhostStyle,
  getPhotoCardDeleteButtonStyle,
  getPhotoCardEmptySlotClass,
  getPhotoCardPaddingClass,
  getPhotoCardResizeHandlePaint,
  getPhotoCardStyle,
  getPhotoCardSurfaceClasses,
  getPhotoCardWellClass,
  resolveAnnotationWellCursorClass,
} from './photoCardSurface';

describe('getPhotoCardCaptionClass', () => {
  it('keeps the caption under the frame in the interface font', () => {
    const className = getPhotoCardCaptionClass();
    expect(className).toContain('font-sans');
    expect(className).not.toContain('font-excalifont');
    expect(className).not.toContain('absolute');
    expect(className).toContain('truncate');
  });
});

describe('getPhotoCardPaddingClass', () => {
  it('uses the same thin frame on every side with or without a caption', () => {
    expect(getPhotoCardPaddingClass(false)).toBe('!p-1');
    expect(getPhotoCardPaddingClass(true)).toBe('!p-1');
  });
});

describe('getPhotoCardDashedGhostStyle', () => {
  it('paints a rounded tile ghost with a dashed border', () => {
    const style = getPhotoCardDashedGhostStyle(false);
    expect(style.backgroundColor).toBe('#ffffff');
    expect(style.borderRadius).toBe(12);
    expect(style.borderStyle).toBe('dashed');
    expect(style.borderWidth).toBe(2);
    expect(style.boxShadow).toBe('none');
  });
});

describe('getPhotoCardStyle', () => {
  it('paints a rounded bordered tile with a light shadow', () => {
    const style = getPhotoCardStyle(false);
    expect(style.backgroundColor).toBe('#ffffff');
    expect(style.borderRadius).toBe(12);
    expect(style.borderWidth).toBe(1);
    expect(style.borderColor).toBe('#e5e7eb');
    expect(style.boxShadow).toContain('4px 12px');
  });

  it('uses the dark surface and a light caption in dark mode', () => {
    const style = getPhotoCardStyle(true);
    expect(style.backgroundColor).toBe('#1f2937');
    expect(style.color).toBe('#e5e7eb');
  });
});

describe('getPhotoCardDeleteButtonStyle', () => {
  it('paints the delete chip in the tile color, not sticky-note yellow', () => {
    const style = getPhotoCardDeleteButtonStyle(false);
    expect(style.backgroundColor).toBe('#ffffff');
    expect(style.color).toBe('#374151');
    expect(style.backgroundColor).not.toBe('#fef08a');
  });
});

describe('getPhotoCardResizeHandlePaint', () => {
  it('uses a neutral wash in light mode instead of a blue accent', () => {
    const paint = getPhotoCardResizeHandlePaint(false);
    expect(paint.hoverBackground).toContain('rgba(17, 24, 39');
    expect(paint.line).toContain('rgba(255, 255, 255');
    expect(paint.activeBackground).not.toBe(paint.hoverBackground);
  });
});

describe('getPhotoCardSurfaceClasses', () => {
  it('rounds the tile and does not clip the drop shadow', () => {
    expect(getPhotoCardSurfaceClasses()).toContain('!rounded-xl');
    expect(getPhotoCardSurfaceClasses()).toContain('overflow-visible');
  });
});

describe('getPhotoCardWellClass', () => {
  it('uses a flat rounded well without a sheen overlay', () => {
    expect(getPhotoCardWellClass()).toContain('overflow-hidden');
    expect(getPhotoCardWellClass()).toContain('rounded-lg');
    expect(getPhotoCardWellClass()).not.toContain('bg-black');
    expect(getPhotoCardWellClass()).not.toContain('after:shadow');
  });
});

describe('getPhotoCardEmptySlotClass', () => {
  it('mutes empty-slot copy on the well', () => {
    expect(getPhotoCardEmptySlotClass()).toContain('text-gray-500');
    expect(getPhotoCardEmptySlotClass()).not.toContain('text-white');
  });
});

describe('getDiagramCardWellClass', () => {
  it('does not use the photo letterbox well', () => {
    expect(getDiagramCardWellClass()).toContain('overflow-hidden');
    expect(getDiagramCardWellClass()).not.toContain('bg-black');
  });
});

describe('resolveAnnotationWellCursorClass', () => {
  it('prefers grab cursors over zoom-in while dragging or resizing', () => {
    expect(
      resolveAnnotationWellCursorClass({ isDragging: true, showZoomCursor: true })
    ).toBe(' cursor-grabbing');
    expect(
      resolveAnnotationWellCursorClass({ isDragging: false, isResizing: true, showZoomCursor: true })
    ).toBe(' cursor-ew-resize');
    expect(
      resolveAnnotationWellCursorClass({ isDragging: false, showZoomCursor: true })
    ).toBe(' cursor-zoom-in');
    expect(
      resolveAnnotationWellCursorClass({ isDragging: false, showZoomCursor: false })
    ).toBe('');
  });
});

describe('getDiagramCardEmptySlotClass', () => {
  it('centers a muted placeholder on a light scene well', () => {
    expect(getDiagramCardEmptySlotClass()).toContain('items-center');
    expect(getDiagramCardEmptySlotClass()).toContain('6965DB');
    expect(getDiagramCardEmptySlotClass()).not.toContain('font-sans');
  });
});
