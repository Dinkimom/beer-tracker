'use client';

import { observer } from 'mobx-react-lite';
import { useEffect, useLayoutEffect } from 'react';

import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { FLOATING_MENU_SHELL, FLOATING_TOOLBAR_GLASS, FLOATING_TOOLBAR_ITEM_IDLE } from '@/features/context-menu/contextMenuClasses';
import { useRootStore } from '@/lib/layers';
import { PLANNER_ZOOM_CHANGE_EVENT, scrollAfterZoom } from '@/lib/planner/plannerZoomAnchor';

import { SWIMLANE_PLACEMENT_TOOLBAR_INSET_PX } from '../utils/swimlanePlacementToolbar';

function applyZoomVar(frame: HTMLElement, zoom: number): void {
  frame.style.setProperty('--planner-zoom', String(zoom));
  frame.querySelector('.planner-board-scroll')?.dispatchEvent(new Event(PLANNER_ZOOM_CHANGE_EVENT));
}

/** Строка колеса в пикселях: Firefox с мышью отдаёт `deltaY` строками. */
const WHEEL_LINE_PX = 16;

interface PlannerBoardZoomProps {
  /** Рамка доски: на ней живёт `--planner-zoom`, внутри — скролл свимлейна. */
  frame: HTMLElement | null;
  /** Вид доски масштабируется (свимлейн по людям или по фичам), не канбан. */
  zoomable: boolean;
}

/**
 * Плавный масштаб свимлейна: Ctrl/⌘ + колесо (и щипок тачпада) уменьшает или увеличивает доску целиком,
 * точка под курсором остаётся на месте. Пока масштаб не 100%, в углу доски — плашка с процентом и сбросом.
 */
export const PlannerBoardZoom = observer(function PlannerBoardZoom({ frame, zoomable }: PlannerBoardZoomProps) {
  const { t } = useI18n();
  const zoom = useRootStore().sprintPlannerUi.zoom;
  const effective = zoom.effective;

  useLayoutEffect(() => {
    zoom.setAvailable(zoomable);
  }, [zoom, zoomable]);

  useLayoutEffect(() => {
    if (frame) applyZoomVar(frame, effective);
  }, [effective, frame]);

  useEffect(() => {
    if (!frame || !zoomable) return undefined;
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      const scroller = frame.querySelector('.planner-board-scroll');
      if (!(scroller instanceof HTMLElement)) return;
      event.preventDefault();
      const from = zoom.value;
      const deltaY = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * WHEEL_LINE_PX : event.deltaY;
      const to = zoom.zoomByWheel(deltaY);
      if (to === from) return;
      // Переменную ставим сразу, не дожидаясь рендера: прокрутка ниже считается по новой раскладке.
      frame.style.setProperty('--planner-zoom', String(to));
      const rect = scroller.getBoundingClientRect();
      const next = scrollAfterZoom({
        cursor: { x: event.clientX - rect.left, y: event.clientY - rect.top },
        from,
        scroll: { left: scroller.scrollLeft, top: scroller.scrollTop },
        to,
        topInset: Number.parseFloat(getComputedStyle(frame).getPropertyValue('--planner-controls-h')) || 0,
      });
      scroller.scrollLeft = next.left;
      scroller.scrollTop = next.top;
      scroller.dispatchEvent(new Event(PLANNER_ZOOM_CHANGE_EVENT));
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => frame.removeEventListener('wheel', onWheel);
  }, [frame, zoom, zoomable]);

  if (!zoom.isZoomed) return null;

  return (
    <div
      aria-label={t('sprintPlanner.swimlane.zoom.label')}
      className={`absolute right-4 flex items-center gap-1 py-1 pl-3 pr-1 !rounded-xl ${FLOATING_MENU_SHELL} ${FLOATING_TOOLBAR_GLASS}`}
      data-testid="planner-zoom"
      role="group"
      style={{ bottom: SWIMLANE_PLACEMENT_TOOLBAR_INSET_PX, zIndex: ZIndex.floatingControls }}
    >
      <span className="min-w-[3ch] text-sm font-medium tabular-nums text-gray-700 dark:text-gray-200">
        {zoom.percent}%
      </span>
      <button
        className={`cursor-pointer rounded-lg px-2 py-1 text-sm transition-all duration-200 active:scale-[0.98] ${FLOATING_TOOLBAR_ITEM_IDLE}`}
        title={t('sprintPlanner.swimlane.zoom.resetTitle')}
        type="button"
        onClick={zoom.reset}
      >
        {t('sprintPlanner.swimlane.zoom.reset')}
      </button>
    </div>
  );
});
