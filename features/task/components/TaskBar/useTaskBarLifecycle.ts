import { computed } from 'mobx';
import { useEffect, useMemo } from 'react';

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

  // Стрелки связей догоняют карточку, когда меняется её размер, откуда бы ни пришло изменение: высота заметки
  // в пределах тех же строк, ширина при ресайзе и long-hover. Сдвиг без смены размера — по концу анимации.
  useEffect(() => {
    const element = document.getElementById(htmlAnchorId);
    if (!element) return;
    let frame = 0;
    const scheduleRedraw = () => {
      if (frame !== 0) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        requestArrowRedraw();
      });
    };
    let observed = false;
    const observer = new ResizeObserver(() => {
      // Первый вызов — при подписке, размер ещё не менялся.
      if (observed) scheduleRedraw();
      observed = true;
    });
    observer.observe(element);
    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === element && ARROW_GEOMETRY_TRANSITIONS.has(event.propertyName)) {
        requestArrowRedraw();
      }
    };
    element.addEventListener('transitionend', onTransitionEnd);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      element.removeEventListener('transitionend', onTransitionEnd);
    };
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
