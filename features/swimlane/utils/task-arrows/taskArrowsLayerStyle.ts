import type { CSSProperties } from 'react';

/**
 * Обратный масштаб доски для слоя стрелок. react-xarrows считает концы по getBoundingClientRect (px экрана)
 * и рисует в px своего слоя; внутри доски с CSS `zoom` эти px умножились бы на масштаб ещё раз.
 */
export const PLANNER_ZOOM_COUNTER_STYLE: CSSProperties = {
  zoom: 'calc(1 / var(--planner-zoom, 1))',
};

/** Общая оболочка слоя стрелок под карточками (z-index задаётся отдельно). */
export const TASK_ARROW_LAYER_SHELL_STYLE: CSSProperties = {
  ...PLANNER_ZOOM_COUNTER_STYLE,
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  height: 0,
  minHeight: 0,
  maxHeight: 0,
  overflow: 'visible',
  pointerEvents: 'none',
  contain: 'layout size style',
};
