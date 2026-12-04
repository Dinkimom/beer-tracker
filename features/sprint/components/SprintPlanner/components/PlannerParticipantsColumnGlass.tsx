'use client';

import type { CSSProperties } from 'react';

import { useLayoutEffect, useRef } from 'react';

import { ZIndex } from '@/constants';
import { FLOATING_TOOLBAR_GLASS } from '@/features/context-menu/contextMenuClasses';
import { PLANNER_ZOOM_CHANGE_EVENT, readPlannerZoom } from '@/lib/planner/plannerZoomAnchor';

interface PlannerParticipantsColumnGlassProps {
  className?: string;
  /** Занять видимую область скролла под шапкой, не раздвигая строки. */
  fillScrollport?: boolean;
  /** Скролл-контейнер доски, по которому плашка берёт высоту; по умолчанию — доска спринта. */
  scrollerSelector?: string;
  style?: CSSProperties;
  width: number;
}

/**
 * Одна стеклянная плашка на всю видимую колонку исполнителей (на доске квартала — колонку направлений и эпиков).
 * Имена строк лежат выше и остаются резкими, карточки под колонкой блюрятся один раз.
 */
export function PlannerParticipantsColumnGlass({
  className = '',
  fillScrollport = false,
  scrollerSelector = '.planner-board-scroll',
  style,
  width,
}: PlannerParticipantsColumnGlassProps) {
  const paneRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!fillScrollport) return undefined;
    const pane = paneRef.current;
    const scroller = pane?.closest(scrollerSelector);
    if (!pane || !(scroller instanceof HTMLElement)) return undefined;

    // Внутри масштабированной доски (`--planner-zoom`) высота видимой области — в единицах доски.
    const apply = () => {
      const controls = Number.parseFloat(getComputedStyle(scroller).getPropertyValue('--planner-controls-h')) || 0;
      const paneHeight = Math.max(0, scroller.clientHeight - controls) / readPlannerZoom(scroller);
      pane.style.height = `${paneHeight}px`;
      pane.style.marginBottom = `${-paneHeight}px`;
    };

    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(scroller);
    scroller.addEventListener(PLANNER_ZOOM_CHANGE_EVENT, apply);
    return () => {
      observer.disconnect();
      scroller.removeEventListener(PLANNER_ZOOM_CHANGE_EVENT, apply);
    };
  }, [fillScrollport, scrollerSelector]);

  return (
    <div
      ref={paneRef}
      aria-hidden
      className={`pointer-events-none ${FLOATING_TOOLBAR_GLASS} ${fillScrollport ? 'planner-lane-glass-fill' : ''} ${className}`}
      style={{
        minWidth: width,
        width,
        zIndex: ZIndex.plannerLaneGlass,
        ...style,
      }}
    >
      {/* Правый край на всю высоту плашки (в т.ч. пустой низ под строками).
          Не border-r на стекле: floating-toolbar-glass задаёт border-color !important. */}
      <div className="absolute inset-y-0 right-0 w-px bg-gray-200 dark:bg-gray-600" />
    </div>
  );
}
