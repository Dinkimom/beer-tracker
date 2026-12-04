'use client';

import { useEffect, useState, type RefObject } from 'react';

import { PLANNER_ZOOM_CHANGE_EVENT, readPlannerZoom } from '@/lib/planner/plannerZoomAnchor';

import {
  intersectParticipantsColumnResizeGeometry,
  type ParticipantsColumnResizeGeometry,
} from '../utils/participantsColumnResizeGeometry';

const SWIMLANE_SELECTORS = {
  header: '[data-planner-days-header]',
  rows: '[data-planner-swimlanes-lanes]',
};

/**
 * Геометрия ручки: sticky left колонки × пересечение шапки+строк с scrollport
 * (без пустого футера под последней строкой).
 */
export function useParticipantsColumnResizeGeometry(
  scrollContainerRef: RefObject<HTMLElement | null>,
  enabled: boolean,
  /** Шапка и строки внутри скролла: ручка не заходит в пустой низ под последней строкой. */
  selectors: { header: string; rows: string } = SWIMLANE_SELECTORS
): (ParticipantsColumnResizeGeometry & { zoom: number }) | null {
  const { header: headerSelector, rows: rowsSelector } = selectors;
  const [geometry, setGeometry] = useState<(ParticipantsColumnResizeGeometry & { zoom: number }) | null>(null);

  useEffect(() => {
    if (!enabled) return;

    const scrollEl = scrollContainerRef.current;
    if (!scrollEl) return;

    const update = () => {
      const scrollRect = scrollEl.getBoundingClientRect();
      const headerEl = scrollEl.querySelector(headerSelector);
      const lanesEl = scrollEl.querySelector(rowsSelector);

      if (!(headerEl instanceof HTMLElement) || !(lanesEl instanceof HTMLElement)) {
        setGeometry({
          left: scrollRect.left,
          top: scrollRect.top,
          height: scrollRect.height,
          zoom: readPlannerZoom(scrollEl),
        });
        return;
      }

      const headerRect = headerEl.getBoundingClientRect();
      const lanesRect = lanesEl.getBoundingClientRect();
      setGeometry({
        ...intersectParticipantsColumnResizeGeometry(
          scrollRect,
          headerRect.top,
          Math.max(headerRect.bottom, lanesRect.bottom)
        ),
        zoom: readPlannerZoom(scrollEl),
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(scrollEl);
    const headerEl = scrollEl.querySelector(headerSelector);
    const lanesEl = scrollEl.querySelector(rowsSelector);
    if (headerEl instanceof HTMLElement) observer.observe(headerEl);
    if (lanesEl instanceof HTMLElement) observer.observe(lanesEl);

    scrollEl.addEventListener('scroll', update, { passive: true });
    scrollEl.addEventListener(PLANNER_ZOOM_CHANGE_EVENT, update);
    window.addEventListener('resize', update);
    window.addEventListener('scroll', update, true);

    return () => {
      observer.disconnect();
      scrollEl.removeEventListener('scroll', update);
      scrollEl.removeEventListener(PLANNER_ZOOM_CHANGE_EVENT, update);
      window.removeEventListener('resize', update);
      window.removeEventListener('scroll', update, true);
    };
  }, [enabled, headerSelector, rowsSelector, scrollContainerRef]);

  return enabled ? geometry : null;
}
