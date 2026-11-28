import type { CSSProperties } from 'react';

interface DiagramCardPaint {
  background: string;
  border: string;
  caption: string;
  shadow: string;
}

const DIAGRAM_PAINT_LIGHT: DiagramCardPaint = {
  background: '#f3f0ff',
  border: '#c5bff5',
  caption: '#5b57c4',
  shadow: '0 1px 2px rgba(105, 101, 219, 0.1), 0 4px 12px rgba(105, 101, 219, 0.12)',
};

const DIAGRAM_PAINT_DARK: DiagramCardPaint = {
  background: '#1c1b2e',
  border: '#4c4890',
  caption: '#c5c1ff',
  shadow: '0 1px 2px rgba(0, 0, 0, 0.3), 0 6px 16px rgba(0, 0, 0, 0.35)',
};

function getDiagramCardPaint(isDark = false): DiagramCardPaint {
  return isDark ? DIAGRAM_PAINT_DARK : DIAGRAM_PAINT_LIGHT;
}

export function getDiagramCardStyle(isDark = false): CSSProperties {
  const paint = getDiagramCardPaint(isDark);
  return {
    backgroundColor: paint.background,
    borderColor: paint.border,
    borderRadius: 12,
    borderStyle: 'solid',
    borderWidth: 1,
    boxShadow: paint.shadow,
    color: paint.caption,
  };
}

export function getDiagramCardDashedGhostStyle(isDark = false): CSSProperties {
  const paint = getDiagramCardPaint(isDark);
  return {
    backgroundColor: paint.background,
    borderColor: paint.border,
    borderRadius: 12,
    borderStyle: 'dashed',
    borderWidth: 2,
    boxShadow: 'none',
    color: paint.caption,
  };
}

export function getDiagramCardDeleteButtonStyle(isDark = false): CSSProperties {
  const paint = getDiagramCardPaint(isDark);
  return {
    backgroundColor: paint.background,
    borderColor: paint.border,
    color: paint.caption,
  };
}
