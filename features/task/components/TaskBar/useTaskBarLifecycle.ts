import { computed } from 'mobx';
import { useContext, useEffect, useMemo } from 'react';

import { SwimlaneArrowSuspendContext } from '@/features/swimlane/SwimlaneArrowRedrawContext';
import { LINK_ARROW_DELETE_HANDLE_SELECTOR } from '@/features/swimlane/utils/task-arrows/linkArrowDeleteHandleHelpers';
import { useRootStore } from '@/lib/layers';

import { shouldCollapseTaskBarLongHoverExpand } from './taskBarHelpers';

/** Анимации карточки, после которых концы её стрелок стоят в другом месте. */
const ARROW_GEOMETRY_TRANSITIONS = new Set(['height', 'left', 'top', 'width']);

export function useTaskBarLifecycle({
  contextMenuOpen,
  effectiveIsDragging,
  htmlAnchorId,
  isLinking,
  isResizing,
  leftPercent,
  longHoverTimeoutRef,
  requestArrowRedraw,
  setIsExpandedByLongHover,
  shouldExpandByLongHover,
  taskId,
  widthPercent,
}: {
  /** Контекстное меню открыто на этой карточке. */
  contextMenuOpen: boolean;
  effectiveIsDragging: boolean;
  htmlAnchorId: string;
  isLinking: boolean;
  /** Карточку тянут за край (ширина или высота заметки). */
  isResizing: boolean;
  leftPercent: number;
  longHoverTimeoutRef: React.MutableRefObject<ReturnType<typeof setTimeout> | null>;
  requestArrowRedraw: () => void;
  setIsExpandedByLongHover: React.Dispatch<React.SetStateAction<boolean>>;
  shouldExpandByLongHover: boolean;
  taskId: string;
  widthPercent: number;
}): void {
  const { sprintPlannerUi } = useRootStore();
  // Флаг через computed: observer карточки подписан на «наведена ли я», а не на любой hover доски.
  const isHoveredSource = useMemo(
    () => computed(() => sprintPlannerUi.cards.hoveredTaskId === taskId),
    [sprintPlannerUi, taskId]
  ).get();

  useEffect(() => {
    if (!effectiveIsDragging) {
      const timeoutId = setTimeout(() => {
        requestArrowRedraw();
      }, 0);
      return () => clearTimeout(timeoutId);
    }
  }, [
    leftPercent,
    widthPercent,
    effectiveIsDragging,
    requestArrowRedraw,
    shouldExpandByLongHover,
  ]);

  // Пока карточку тянут за край, стрелки скрыты; отпустили — один пересчёт по итоговому размеру и показ.
  const suspendArrows = useContext(SwimlaneArrowSuspendContext);
  useEffect(() => {
    if (!isResizing || !suspendArrows) return undefined;
    return suspendArrows();
  }, [isResizing, suspendArrows]);

  // Стрелки связей догоняют карточку после анимации размера и места (long-hover, перенос заметки по строкам).
  useEffect(() => {
    const element = document.getElementById(htmlAnchorId);
    if (!element) return;
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === element && ARROW_GEOMETRY_TRANSITIONS.has(event.propertyName)) {
        requestArrowRedraw();
      }
    };
    element.addEventListener('transitionend', onTransitionEnd);
    return () => element.removeEventListener('transitionend', onTransitionEnd);
  }, [htmlAnchorId, requestArrowRedraw]);

  useEffect(() => {
    if (!effectiveIsDragging && !isLinking) return;
    if (longHoverTimeoutRef.current) {
      clearTimeout(longHoverTimeoutRef.current);
      longHoverTimeoutRef.current = null;
    }
    setIsExpandedByLongHover(false);
  }, [effectiveIsDragging, isLinking, longHoverTimeoutRef, setIsExpandedByLongHover]);

  useEffect(() => {
    return () => {
      if (longHoverTimeoutRef.current) {
        clearTimeout(longHoverTimeoutRef.current);
        longHoverTimeoutRef.current = null;
      }
    };
  }, [longHoverTimeoutRef]);

  useEffect(() => {
    const isPointerOverCard = document.getElementById(htmlAnchorId)?.matches(':hover') ?? false;
    const isPointerOverLinkDeleteHandle =
      document.querySelector(`${LINK_ARROW_DELETE_HANDLE_SELECTOR}:hover`) != null;
    if (
      shouldCollapseTaskBarLongHoverExpand({
        contextMenuOpenForThis: contextMenuOpen,
        isHoveredSource,
        isPointerOverCard,
        isPointerOverLinkDeleteHandle,
      })
    ) {
      setIsExpandedByLongHover(false);
    }
  }, [contextMenuOpen, htmlAnchorId, isHoveredSource, setIsExpandedByLongHover]);
}
