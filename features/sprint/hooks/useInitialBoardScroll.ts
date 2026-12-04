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

import { scrollContainerToCurrentCell, shouldSkipScrollToCurrentDay } from './useScrollToCurrentDayHelpers';

/** Пауза после прокрутки, после которой позиция пишется в localStorage. */
const SAVE_SCROLL_DELAY_MS = 300;

/** Сколько раз (через DELAYS.SCROLL_ATTEMPT) ждём доску при загрузке — около 15 с: данные трекера бывают медленными. */
const RESTORE_MAX_ATTEMPTS = 100;

/** Ввод на доске, которым пользователь сам её двигает. */
const USER_SCROLL_INPUTS = ['wheel', 'pointerdown', 'touchstart'] as const;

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

function canScrollTo(container: HTMLDivElement, target: { left: number; top: number }): boolean {
  return (
    container.scrollWidth - container.clientWidth >= target.left - 1 &&
    container.scrollHeight - container.clientHeight >= target.top - 1
  );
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
    // Без спринта не знаем, чьё место вспоминать: ждём его, а не крутим к сегодняшнему дню.
    if (!isMounted || hasScrolledRef.current || selectedSprintId == null) return;

    const saved = recallBoardScroll(getFromStorage<unknown>(STORAGE_KEYS.BOARD_SCROLL_POSITIONS, null), selectedSprintId);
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

    let timer = 0;
    // Пока доска грузится, пользователь мог уже начать листать сам — тогда его место важнее запомненного.
    let userMoved = false;
    const onUserInput = (event: Event) => {
      if (event.target instanceof Node && scrollContainerRef.current?.contains(event.target)) userMoved = true;
    };
    const done = () => {
      hasScrolledRef.current = true;
    };

    // Доска грузится лениво, строки и задачи — после неё: ждём, пока появится свимлейн и прокрутка
    // дотянется до цели, иначе браузер обрежет её по ещё пустой доске.
    const scrollOnLoad = (attempt: number) => {
      if (hasScrolledRef.current) return;
      if (viewMode !== 'full' && viewMode !== 'features') return done();
      if (userMoved) return done();
      const container = scrollContainerRef.current;
      const target = saved && container ? boardScrollToScreen(saved, readPlannerZoom(container)) : null;
      const ready = isSwimlaneScroller(container) && (target == null || canScrollTo(container, target));
      if (!ready) {
        if (attempt < RESTORE_MAX_ATTEMPTS) timer = window.setTimeout(() => scrollOnLoad(attempt + 1), DELAYS.SCROLL_ATTEMPT);
        else done();
        return;
      }
      if (target) {
        container.scrollLeft = target.left;
        container.scrollTop = target.top;
        return done();
      }
      // Demo: keep the sprint start (week beginning) in frame instead of centering on «today».
      if (isDemoPlanner) {
        container.scrollLeft = 0;
        return done();
      }
      scrollContainerToCurrentCell(container, 0, done);
    };

    for (const type of USER_SCROLL_INPUTS) document.addEventListener(type, onUserInput, { capture: true, passive: true });
    timer = window.setTimeout(() => scrollOnLoad(0), DELAYS.INITIAL_SCROLL);
    return () => {
      window.clearTimeout(timer);
      for (const type of USER_SCROLL_INPUTS) document.removeEventListener(type, onUserInput, { capture: true });
    };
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
