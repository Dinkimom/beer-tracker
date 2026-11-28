import type { CSSProperties } from 'react';

/**
 * Фото- и видео-карточка — медиа-плитка в общем языке доски: скругление и тонкая рамка как у
 * карточки задачи, нейтральная поверхность темы, лёгкая тень, подпись обычным шрифтом интерфейса.
 */
interface PhotoCardPaint {
  background: string;
  border: string;
  caption: string;
  shadow: string;
}

/** Скругление карточки; колодец внутри — на шаг меньше (`rounded-lg`). */
const PHOTO_CARD_RADIUS_PX = 12;

interface PhotoCardResizeHandlePaint {
  activeBackground: string;
  hoverBackground: string;
  line: string;
}

const PHOTO_PAINT_LIGHT: PhotoCardPaint = {
  background: '#ffffff',
  border: '#e5e7eb',
  caption: '#374151',
  shadow: '0 1px 2px rgba(16, 24, 40, 0.06), 0 4px 12px rgba(16, 24, 40, 0.08)',
};

const PHOTO_PAINT_DARK: PhotoCardPaint = {
  background: '#1f2937',
  border: '#374151',
  caption: '#e5e7eb',
  shadow: '0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 16px rgba(0, 0, 0, 0.35)',
};

function getPhotoCardPaint(isDark = false): PhotoCardPaint {
  return isDark ? PHOTO_PAINT_DARK : PHOTO_PAINT_LIGHT;
}

export function getPhotoCardStyle(isDark = false): CSSProperties {
  const paint = getPhotoCardPaint(isDark);
  return {
    backgroundColor: paint.background,
    borderColor: paint.border,
    borderRadius: PHOTO_CARD_RADIUS_PX,
    borderStyle: 'solid',
    borderWidth: 1,
    boxShadow: paint.shadow,
    color: paint.caption,
  };
}

export function getPhotoCardDeleteButtonStyle(isDark = false): CSSProperties {
  const paint = getPhotoCardPaint(isDark);
  return {
    backgroundColor: paint.background,
    borderColor: isDark ? '#4b5563' : '#d1d5db',
    color: paint.caption,
  };
}

/** Превью постановки фото: та же плитка пунктиром. */
export function getPhotoCardDashedGhostStyle(isDark = false): CSSProperties {
  const paint = getPhotoCardPaint(isDark);
  return {
    backgroundColor: paint.background,
    borderColor: isDark ? '#4b5563' : '#d1d5db',
    borderRadius: PHOTO_CARD_RADIUS_PX,
    borderStyle: 'dashed',
    borderWidth: 2,
    boxShadow: 'none',
    color: paint.caption,
  };
}

/**
 * Inline-цвета рукоятки ресайза: нейтральные, читаемы и на светлой плитке, и поверх кадра.
 */
export function getPhotoCardResizeHandlePaint(isDark = false): PhotoCardResizeHandlePaint {
  if (isDark) {
    return {
      hoverBackground: 'rgba(255, 255, 255, 0.22)',
      activeBackground: 'rgba(255, 255, 255, 0.42)',
      line: 'rgba(255, 255, 255, 0.88)',
    };
  }
  return {
    hoverBackground: 'rgba(17, 24, 39, 0.2)',
    activeBackground: 'rgba(17, 24, 39, 0.36)',
    line: 'rgba(255, 255, 255, 0.95)',
  };
}

export function getPhotoCardSurfaceClasses(): string {
  return '!rounded-xl overflow-visible shadow-none';
}

export function getPhotoCardPaddingClass(_hasFooter = false): string {
  return '!p-1';
}

/** Подпись под кадром — строкой интерфейса, как заголовок карточки задачи. */
export function getPhotoCardCaptionClass(): string {
  return 'mt-1.5 mb-1 block w-full shrink-0 truncate px-1.5 text-left font-sans text-xs font-medium leading-tight';
}

/** Колодец кадра: скруглён на шаг меньше карточки, нейтральный фон темы под пустой слот и поля вокруг фото. */
export function getPhotoCardWellClass(): string {
  return 'relative min-h-0 flex-1 overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-900';
}

export function getPhotoCardEmptySlotClass(): string {
  return 'flex h-full w-full flex-col items-center justify-center gap-1 px-2 text-center font-sans text-[10px] leading-tight text-gray-500 dark:text-gray-400';
}

/** Колодец схемы без чёрного паспарту — фон задаётся цветом сцены. */
export function getDiagramCardWellClass(): string {
  return 'relative min-h-0 flex-1 overflow-hidden rounded-lg';
}

/** Курсор колодца фото/схемы: drag/resize важнее zoom-in. */
export function resolveAnnotationWellCursorClass(input: {
  isDragging: boolean;
  isResizing?: boolean;
  showZoomCursor: boolean;
}): string {
  if (input.isDragging) {
    return ' cursor-grabbing';
  }
  if (input.isResizing) {
    return ' cursor-ew-resize';
  }
  if (input.showZoomCursor) {
    return ' cursor-zoom-in';
  }
  return '';
}

export function getDiagramCardEmptySlotClass(): string {
  return 'flex h-full w-full items-center justify-center text-[#6965DB]/45 dark:text-[#c5c1ff]/45';
}
