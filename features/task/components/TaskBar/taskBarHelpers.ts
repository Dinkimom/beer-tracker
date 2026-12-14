import type { Task, TaskPosition } from '@/types';
import type { DraggableAttributes } from '@dnd-kit/core';
import type { SyntheticListenerMap } from '@dnd-kit/core/dist/hooks/utilities';
import type { CSSProperties, FocusEvent } from 'react';

import { CARD_MARGIN, ZIndex } from '@/constants';
import { SWIMLANE_TASK_ROW_VERTICAL_INSET_PX } from '@/features/swimlane/utils/taskLayerTaskLayout';
import { taskMatchesNameFilter } from '@/features/task/utils/taskMatchesNameFilter';
import {
  ONBOARDING_SAMPLE_TASK_ID,
  isOnboardingSampleTaskId,
} from '@/lib/plannerOnboarding/onboardingDemoLane';

import { resolveHoverExpandTargetDurationParts } from './taskBarHoverExpandFit';

const TASK_BAR_LONG_HOVER_EXPAND_MAX_DURATION_PARTS = 5;

export function resolveTaskBarDragActivationProps(params: {
  attributes: DraggableAttributes;
  inlineTitleEditor?: unknown;
  interactionDisabled: boolean;
  isResizing: boolean;
  listeners?: SyntheticListenerMap;
}): DraggableAttributes & SyntheticListenerMap {
  const { attributes, inlineTitleEditor, interactionDisabled, isResizing, listeners } = params;
  if (isResizing || interactionDisabled) return {} as DraggableAttributes & SyntheticListenerMap;
  if (inlineTitleEditor) {
    const { onKeyDown: _onKeyDown, onKeyUp: _onKeyUp, ...pointerListeners } = listeners ?? {};
    return { ...pointerListeners, ...attributes } as DraggableAttributes & SyntheticListenerMap;
  }
  return { ...listeners, ...attributes } as DraggableAttributes & SyntheticListenerMap;
}

export function resolveTaskBarDisplayDimensions(params: {
  isResizing: boolean;
  leftPercent: number;
  resizePreviewDuration: number | null;
  resizePreviewStartCell: number | null;
  swimlaneTimelineTotalParts: number;
  widthPercent: number;
}): { displayLeftPercent: number; displayWidthPercent: number } {
  const displayWidthPercent =
    params.isResizing && params.resizePreviewDuration !== null
      ? (params.resizePreviewDuration / params.swimlaneTimelineTotalParts) * 100
      : params.widthPercent;
  const displayLeftPercent =
    params.isResizing && params.resizePreviewStartCell !== null
      ? (params.resizePreviewStartCell / params.swimlaneTimelineTotalParts) * 100
      : params.leftPercent;
  return { displayLeftPercent, displayWidthPercent };
}

export function resolveTaskBarLongHoverExpand(params: {
  duration: number;
  effectiveIsDragging: boolean;
  hoverExpandFitDurationParts?: number | null;
  isDraftTask: boolean;
  isExpandedByLongHover: boolean;
  isLinking?: boolean;
  isPhotoCard?: boolean;
  isResizing: boolean;
  swimlaneBarDurationParts?: number;
  swimlaneTimelineTotalParts: number;
}): {
  expandedMinWidthPercent: number;
  isNarrowForLongHoverExpand: boolean;
  shouldExpandByLongHover: boolean;
} {
  const barDurationParts = params.swimlaneBarDurationParts ?? params.duration;
  const isNarrowForLongHoverExpand =
    !params.isDraftTask &&
    !params.isPhotoCard &&
    barDurationParts <= TASK_BAR_LONG_HOVER_EXPAND_MAX_DURATION_PARTS;
  const shouldExpandByLongHover =
    params.isExpandedByLongHover &&
    isNarrowForLongHoverExpand &&
    !params.effectiveIsDragging &&
    !params.isLinking &&
    !params.isResizing;
  const expandDurationParts = resolveHoverExpandTargetDurationParts({
    currentDurationParts: barDurationParts,
    measuredFitDurationParts: params.hoverExpandFitDurationParts ?? null,
  });
  const expandedMinWidthPercent =
    (expandDurationParts / params.swimlaneTimelineTotalParts) * 100;
  return { isNarrowForLongHoverExpand, shouldExpandByLongHover, expandedMinWidthPercent };
}

export function resolveTaskBarContentLayout(params: {
  durationParts: number;
  displayWidthPercent: number;
  expandedMinWidthPercent: number;
  shouldExpandByLongHover: boolean;
}): { contentDurationParts: number; contentWidthPercent: number } {
  if (!params.shouldExpandByLongHover) {
    return {
      contentDurationParts: params.durationParts,
      contentWidthPercent: params.displayWidthPercent,
    };
  }
  return {
    contentDurationParts: params.durationParts,
    contentWidthPercent: Math.max(params.displayWidthPercent, params.expandedMinWidthPercent),
  };
}

export function buildTaskBarWidthCss(
  displayWidthPercent: number,
  expandedMinWidthPercent: number
): { baseWidthCss: string; expandedWidthCss: string } {
  const baseWidthCss = `calc(${displayWidthPercent}% - ${CARD_MARGIN * 2}px)`;
  const expandedWidthPercent = Math.max(displayWidthPercent, expandedMinWidthPercent);
  const expandedWidthCss = `calc(${expandedWidthPercent}% - ${CARD_MARGIN * 2}px)`;
  return { baseWidthCss, expandedWidthCss };
}

/** Горизонтальная геометрия карточки задачи на таймлайне свимлейна. */
export function buildSwimlaneTaskBarHorizontalStyle(params: {
  durationCells: number;
  startCell: number;
  timelineTotalParts: number;
}): Pick<CSSProperties, 'left' | 'width'> {
  const startPercent = (params.startCell / params.timelineTotalParts) * 100;
  const widthPercent = (params.durationCells / params.timelineTotalParts) * 100;
  return {
    left: `calc(${startPercent}% + ${CARD_MARGIN}px)`,
    width: `calc(${widthPercent}% - ${CARD_MARGIN * 2}px)`,
  };
}

/** Правый край чипа «Отстаёт» внутри поля ячейки. Линия заканчивается здесь же. */
export const SWIMLANE_OVERDUE_BASELINE_CHIP_END_INSET_PX = 4;

/**
 * Overdue-baseline: продолжение от правого края карточки (startCell = конец плана).
 * Левый край заходит под карточку; правый совпадает с карточкой, заканчивающейся в той же ячейке.
 * endInsetPx сдвигает правый край влево — у линии отставания это край чипа.
 */
export function buildSwimlaneOverdueBaselineStripHorizontalStyle(params: {
  durationCells: number;
  endInsetPx?: number;
  startCell: number;
  timelineTotalParts: number;
}): Pick<CSSProperties, 'left' | 'width'> {
  const startPercent = (params.startCell / params.timelineTotalParts) * 100;
  const widthPercent = (params.durationCells / params.timelineTotalParts) * 100;
  const endInsetPx = params.endInsetPx ?? 0;
  const width = endInsetPx === 0 ? `${widthPercent}%` : `calc(${widthPercent}% - ${endInsetPx}px)`;
  return {
    // Встык к правому краю карточки, без нахлёста: под полупрозрачной карточкой хвост был бы виден.
    left: `calc(${startPercent}% - ${CARD_MARGIN}px)`,
    width,
  };
}

export function resolveTaskBarOnboardingDataset(
  taskId: string,
  showResizeHandle: boolean,
  dragging: boolean,
  assigneeShift = false
): Record<string, string> {
  const dataset: Record<string, string> = { 'data-onboarding-card': '' };
  if (!isOnboardingSampleTaskId(taskId)) {
    return dataset;
  }
  dataset['data-onboarding-sample'] = '';
  if (taskId !== ONBOARDING_SAMPLE_TASK_ID) {
    return dataset;
  }
  if (showResizeHandle) {
    dataset['data-onboarding-show-handle'] = '';
  }
  if (dragging) {
    dataset['data-onboarding-dragging'] = '';
  }
  if (assigneeShift) {
    dataset['data-onboarding-assignee-shift'] = '';
  }
  return dataset;
}

/** Класс из globals.css: гасит анимацию ширины `.task-bar-item` на время ресайза/оверлея. */
export const TASK_BAR_INSTANT_GEOMETRY_CLASS = 'task-bar-item-instant-geometry';

export function resolveTaskBarInstantGeometryClass(params: {
  hideSourceForOverlay: boolean;
  isResizing: boolean;
}): string {
  return params.hideSourceForOverlay || params.isResizing ? TASK_BAR_INSTANT_GEOMETRY_CLASS : '';
}

export function scaleTaskBarHeightByDuration(
  height: CSSProperties['height'],
  durationParts: number,
  committedDurationParts = 1
): string | undefined {
  if (typeof height !== 'string' || !height.endsWith('px')) {
    return undefined;
  }
  const currentHeightPx = Number.parseFloat(height);
  if (!Number.isFinite(currentHeightPx) || currentHeightPx <= 0) {
    return undefined;
  }
  const committed = Math.max(1, committedDurationParts);
  const preview = Math.max(1, durationParts);
  return `${(currentHeightPx / committed) * preview}px`;
}

export function buildTaskBarLayoutStyle(params: {
  baseWidthCss: string;
  committedHeightDurationParts?: number;
  customStyleLayout: CSSProperties;
  displayLeftPercent: number;
  expandedWidthCss: string;
  hideSourceForOverlay: boolean;
  scaleHeightByDurationParts?: number;
  shouldExpandByLongHover: boolean;
  transformCss?: string;
}): CSSProperties {
  const layout: CSSProperties = {
    left: `calc(${params.displayLeftPercent}% + ${CARD_MARGIN}px)`,
    width: params.shouldExpandByLongHover ? params.expandedWidthCss : params.baseWidthCss,
    top: `${SWIMLANE_TASK_ROW_VERTICAL_INSET_PX}px`,
    bottom: `${SWIMLANE_TASK_ROW_VERTICAL_INSET_PX}px`,
    transform: params.hideSourceForOverlay ? undefined : params.transformCss,
    ...params.customStyleLayout,
  };
  if (layout.height != null) {
    layout.bottom = 'auto';
  }
  if (params.scaleHeightByDurationParts != null) {
    const scaledHeight = scaleTaskBarHeightByDuration(
      layout.height,
      params.scaleHeightByDurationParts,
      params.committedHeightDurationParts
    );
    if (scaledHeight) {
      layout.height = scaledHeight;
    }
  }
  return layout;
}

export function resolveHasQaTaskInSwimlane(params: {
  isQATask: boolean;
  qaTasksMap?: Map<string, Task>;
  task: Task;
  taskPositions?: Map<string, TaskPosition>;
}): boolean {
  if (!params.taskPositions || !params.qaTasksMap || params.isQATask) return false;
  const qaTask = params.qaTasksMap.get(params.task.id);
  return qaTask ? params.taskPositions.has(qaTask.id) : false;
}

export function resolveTaskBarEffectiveOpacity(params: {
  customStyleOpacity?: number;
  /** Контекстное меню открыто на другой карточке и просит приглушить остальные. */
  dimmedByContextMenu: boolean;
  /** В полосе нагрузки выбран другой человек: карточка гаснет, как при поиске без совпадения. */
  dimmedByPersonFocus?: boolean;
  globalNameFilter?: string;
  task: Task;
}): number {
  const matchesFilter =
    !params.dimmedByPersonFocus && taskMatchesNameFilter(params.task, params.globalNameFilter);
  const taskOpacity = matchesFilter ? 1 : 0.3;
  const opacityFromParent = params.customStyleOpacity ?? 1;
  const pendingApprovalOpacity = params.task.pendingApproval === true ? 0.65 : 1;
  return opacityFromParent * taskOpacity * pendingApprovalOpacity * (params.dimmedByContextMenu ? 0.5 : 1);
}

export function resolveTaskBarZIndex(params: {
  effectiveIsDragging: boolean;
  /** Планер: DragOverlay несёт визуал — source не должен перекрывать drop-preview (z=1200 vs 1). */
  hideSourceForOverlay?: boolean;
  inlineTitleEditor?: unknown;
  isInError: boolean;
  isPhotoCard?: boolean;
  isStickyNote?: boolean;
  quickAddMenu?: unknown;
  shouldExpandByLongHover: boolean;
}): number {
  if (params.effectiveIsDragging && !params.hideSourceForOverlay) {
    return ZIndex.dragPreview;
  }
  if (params.quickAddMenu || params.inlineTitleEditor) return ZIndex.floatingControls;
  if (params.shouldExpandByLongHover) return ZIndex.arrowsHovered;
  if (params.isStickyNote || params.isPhotoCard) return ZIndex.stickyNote;
  if (params.isInError) return ZIndex.stickyElevated;
  return ZIndex.stickyInContent;
}

export function taskBarHasPendingApprovalToolbar(input: {
  planPatchToolbar: boolean;
  showNoteToolbar: boolean;
  swimlaneCommentId: string | null;
}): boolean {
  return input.planPatchToolbar || (input.showNoteToolbar && input.swimlaneCommentId != null);
}

/** Карточка с тулбаром под ней должна быть выше карточек следующих строк. Drag и меню остаются выше. */
export function resolveVisibleTaskBarZIndex(input: {
  pendingApprovalToolbar: boolean;
  /** Призрак задачи, взятой в работу мимо доски: под ним капсула «в план». */
  takenOutsidePlan?: boolean;
  taskBarZIndex: number;
}): number {
  if (!input.pendingApprovalToolbar && !input.takenOutsidePlan) {
    return input.taskBarZIndex;
  }
  return Math.max(input.taskBarZIndex, ZIndex.agentPendingApproval);
}

/**
 * Карточка, чей слой задан тулбаром правки агента, а не переносом, меню или редактором. Пока её
 * тулбар виден, CSS поднимает её над соседними правками (`[data-agent-pending-host]`, globals.css).
 */
export function agentPendingToolbarHostAttr(input: {
  pendingApprovalToolbar: boolean;
  taskBarZIndex: number;
}): '' | undefined {
  return input.pendingApprovalToolbar && input.taskBarZIndex <= ZIndex.agentPendingApproval ? '' : undefined;
}

/** Root style: при overlay-drag source полностью hidden, чтобы drop-preview был виден в слоте. */
export function resolveTaskBarRootStyle(params: {
  hideSourceForOverlay: boolean;
  layoutStyle: CSSProperties;
  taskBarZIndex: number;
}): CSSProperties {
  return {
    ...params.layoutStyle,
    visibility: params.hideSourceForOverlay ? 'hidden' : params.layoutStyle.visibility,
    zIndex: params.taskBarZIndex,
  };
}

export function shouldStartLongHoverExpand(params: {
  effectiveIsDragging: boolean;
  isDraftTask: boolean;
  isLinking?: boolean;
  isNarrowForLongHoverExpand: boolean;
  isResizing: boolean;
}): boolean {
  return (
    !params.isDraftTask &&
    params.isNarrowForLongHoverExpand &&
    !params.effectiveIsDragging &&
    !params.isLinking &&
    !params.isResizing
  );
}

/** Не схлопывать long-hover, пока открыто меню этой карточки, курсор над ней или над крестиком связи. */
export function shouldCollapseTaskBarLongHoverExpand(params: {
  contextMenuOpenForThis: boolean;
  isHoveredSource?: boolean;
  isPointerOverCard: boolean;
  isPointerOverLinkDeleteHandle?: boolean;
}): boolean {
  if (params.contextMenuOpenForThis) return false;
  if (params.isHoveredSource) return false;
  if (params.isPointerOverLinkDeleteHandle) return false;
  return !params.isPointerOverCard;
}

export function shouldHandleTaskBarClick(params: {
  clickStartPos: { x: number; y: number } | null;
  clientX: number;
  clientY: number;
  effectiveIsDragging: boolean;
  isResizing: boolean;
  target: HTMLElement;
}): boolean {
  if (!params.clickStartPos || params.effectiveIsDragging || params.isResizing) return false;
  const deltaX = Math.abs(params.clientX - params.clickStartPos.x);
  const deltaY = Math.abs(params.clientY - params.clickStartPos.y);
  if (deltaX >= 5 || deltaY >= 5) return false;
  return !params.target.closest('a');
}

export function shouldCancelInlineEditorOnFocusOut<T>(params: {
  currentTarget: { contains: (node: T) => boolean } | null;
  persistDraft?: boolean;
  relatedTarget: T | null;
}): boolean {
  if (params.persistDraft) {
    return false;
  }
  const root = params.currentTarget;
  if (root == null) {
    return false;
  }
  const next = params.relatedTarget;
  if (next == null) {
    return true;
  }
  return !root.contains(next);
}

/** Фокус ушёл из карточки — отменить инлайн-редактор (кроме заметок: их черновик живёт). */
export function cancelInlineEditorOnFocusOut(
  event: FocusEvent<HTMLElement>,
  onCancel: (() => void) | undefined,
  persistDraft: boolean
): void {
  const next = event.relatedTarget;
  if (
    onCancel &&
    shouldCancelInlineEditorOnFocusOut({
      currentTarget: event.currentTarget,
      persistDraft,
      relatedTarget: next instanceof Node ? next : null,
    })
  ) {
    onCancel();
  }
}
