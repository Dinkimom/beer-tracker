/**
 * Прокрутка свимлейна при загрузке: туда, где пользователь остановился в этом спринте, а если там ещё
 * не были — к текущей ячейке. Пока доска открыта, позиция запоминается по спринтам.
 */

import type { SprintInfo, SprintListItem } from '@/types/tracker';

import { useEffect, useRef } from 'react';

import { useDemoPlannerShell } from '@/contexts/DemoPlannerShellContext';
import { STORAGE_KEYS } from '@/hooks/localStorage/storageKeys';
import { getFromStorage, saveToStorage } from '@/hooks/localStorage/storagePrimitives';
import {
  boardScrollFromScreen,
  boardScrollToScreen,
  recallBoardScroll,
  rememberBoardScroll,
} from '@/lib/planner/plannerBoardScrollMemory';
import { readPlannerZoom } from '@/lib/planner/plannerZoomAnchor';
import { DELAYS } from '@/utils/constants';

import {
  scrollContainerToCurrentCell,
  scrollContainerToPoint,
  shouldSkipScrollToCurrentDay,
} from './useScrollToCurrentDayHelpers';

/** Пауза после прокрутки, после которой позиция пишется в localStorage. */
const SAVE_SCROLL_DELAY_MS = 300;

interface UseInitialBoardScrollProps {
  isMounted: boolean;
  scrollContainerRef: React.RefObject<HTMLDivElement | null>;
  selectedSprintId: number | null;
  sprintInfo: SprintInfo | null;
  sprints: SprintListItem[];
  viewMode: 'compact' | 'features' | 'full' | 'kanban';
}

function isSwimlaneScroller(element: EventTarget | null): element is HTMLDivElement {
  return element instanceof HTMLDivElement && element.querySelector('[data-planner-swimlanes-row]') != null;
}

export function useInitialBoardScroll({
  isMounted,
  viewMode,
  sprintInfo,
  selectedSprintId,
  sprints,
  scrollContainerRef,
}: UseInitialBoardScrollProps) {
  const { isDemoPlanner } = useDemoPlannerShell();
  const hasScrolledRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isMounted || hasScrolledRef.current) return;

    const saved =
      selectedSprintId == null
        ? null
        : recallBoardScroll(getFromStorage<unknown>(STORAGE_KEYS.BOARD_SCROLL_POSITIONS, null), selectedSprintId);
    const selectedSprint = sprints.find((s) => s.id === selectedSprintId);
    if (
      !saved &&
      shouldSkipScrollToCurrentDay({
        hasScrolled: hasScrolledRef.current,
        selectedSprint,
        sprintInfo,
      })
    ) {
      hasScrolledRef.current = true;
      return;
    }

    const scrollOnLoad = () => {
      const container = scrollContainerRef.current;
      if (!container || hasScrolledRef.current) return;
      const done = () => {
        hasScrolledRef.current = true;
      };

      if (viewMode !== 'full' && viewMode !== 'features') {
        done();
        return;
      }

      if (saved) {
        scrollContainerToPoint(container, boardScrollToScreen(saved, readPlannerZoom(container)), 0, done);
        return;
      }

      // Demo: keep the sprint start (week beginning) in frame instead of centering on «today».
      if (isDemoPlanner) {
        container.scrollLeft = 0;
        done();
        return;
      }

      scrollContainerToCurrentCell(container, 0, done);
    };

    const timeoutId = setTimeout(scrollOnLoad, DELAYS.INITIAL_SCROLL);
    return () => clearTimeout(timeoutId);
  }, [isDemoPlanner, isMounted, viewMode, sprintInfo, selectedSprintId, sprints, scrollContainerRef]);

  // Запоминаем, где остановилась прокрутка свимлейна. Скролл не всплывает — слушаем с захватом на документе:
  // сама доска грузится лениво и при смене вида монтируется заново.
  useEffect(() => {
    if (selectedSprintId == null) return undefined;
    let timer = 0;
    const onScroll = (event: Event) => {
      const container = event.target;
      if (!hasScrolledRef.current || container !== scrollContainerRef.current || !isSwimlaneScroller(container)) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        const point = boardScrollFromScreen(
          { left: container.scrollLeft, top: container.scrollTop },
          readPlannerZoom(container)
        );
        const memory = getFromStorage<unknown>(STORAGE_KEYS.BOARD_SCROLL_POSITIONS, null);
        saveToStorage(STORAGE_KEYS.BOARD_SCROLL_POSITIONS, rememberBoardScroll(memory, selectedSprintId, point, Date.now()));
      }, SAVE_SCROLL_DELAY_MS);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [scrollContainerRef, selectedSprintId]);
}
