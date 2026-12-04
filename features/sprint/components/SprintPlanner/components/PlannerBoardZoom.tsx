'use client';

import { reaction } from 'mobx';
import { observer } from 'mobx-react-lite';
import { useEffect, useLayoutEffect } from 'react';

import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';
import { FLOATING_MENU_SHELL, FLOATING_TOOLBAR_GLASS, FLOATING_TOOLBAR_ITEM_IDLE } from '@/features/context-menu/contextMenuClasses';
import { STORAGE_KEYS } from '@/hooks/localStorage/storageKeys';
import { getFromStorage, saveToStorage } from '@/hooks/localStorage/storagePrimitives';
import { useRootStore } from '@/lib/layers';
import { PLANNER_ZOOM_CHANGE_EVENT, scrollAfterZoom } from '@/lib/planner/plannerZoomAnchor';

import { SWIMLANE_PLACEMENT_TOOLBAR_INSET_PX } from '../utils/swimlanePlacementToolbar';

/**
 * Ставит масштаб доски и, если задано, прокрутку после него, затем сообщает шапке, колонке и стрелкам.
 * Тот же масштаб второй раз не применяется: рендер плашки после шага колеса не пересчитывает доску заново.
 */
function applyZoom(frame: HTMLElement, zoom: number, scroll?: { left: number; top: number }): void {
  const scroller = frame.querySelector('.planner-board-scroll');
  if (frame.style.getPropertyValue('--planner-zoom') === String(zoom) && !scroll) return;
  frame.style.setProperty('--planner-zoom', String(zoom));
  if (!(scroller instanceof HTMLElement)) return;
  if (scroll) {
    scroller.scrollLeft = scroll.left;
    scroller.scrollTop = scroll.top;
  }
  scroller.dispatchEvent(new Event(PLANNER_ZOOM_CHANGE_EVENT));
}

/** Пауза после последнего шага масштаба, после которой он пишется в localStorage. */
const SAVE_ZOOM_DELAY_MS = 300;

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

  // Масштаб переживает перезагрузку: читаем до первой отрисовки доски, пишем после паузы.
  useLayoutEffect(() => {
    zoom.setValue(getFromStorage<number>(STORAGE_KEYS.PLANNER_ZOOM, 1));
  }, [zoom]);

  useEffect(() => {
    let timer = 0;
    const dispose = reaction(
      () => zoom.value,
      (value) => {
        window.clearTimeout(timer);
        timer = window.setTimeout(() => saveToStorage(STORAGE_KEYS.PLANNER_ZOOM, value), SAVE_ZOOM_DELAY_MS);
      }
    );
    return () => {
      dispose();
      window.clearTimeout(timer);
    };
  }, [zoom]);

  useLayoutEffect(() => {
    zoom.setAvailable(zoomable);
  }, [zoom, zoomable]);

  useLayoutEffect(() => {
    if (frame) applyZoom(frame, effective);
  }, [effective, frame]);

  useEffect(() => {
    if (!frame || !zoomable) return undefined;
    // Тачпад и мышь шлют несколько событий за кадр, а каждая смена масштаба — пересчёт раскладки всей доски.
    // Копим прокрутку колеса и применяем один раз за кадр.
    let pendingDeltaY = 0;
    let cursor = { x: 0, y: 0 };
    let frameRequest = 0;
    const flush = () => {
      frameRequest = 0;
      const scroller = frame.querySelector('.planner-board-scroll');
      const from = zoom.value;
      const to = zoom.zoomByWheel(pendingDeltaY);
      pendingDeltaY = 0;
      if (!(scroller instanceof HTMLElement) || to === from) return;
      // Всё нужное читаем до записи масштаба: после неё браузер пересчитал бы раскладку лишний раз.
      const rect = scroller.getBoundingClientRect();
      const next = scrollAfterZoom({
        cursor: { x: cursor.x - rect.left, y: cursor.y - rect.top },
        from,
        scroll: { left: scroller.scrollLeft, top: scroller.scrollTop },
        to,
        topInset: Number.parseFloat(getComputedStyle(frame).getPropertyValue('--planner-controls-h')) || 0,
      });
      applyZoom(frame, to, next);
    };
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      pendingDeltaY += event.deltaMode === WheelEvent.DOM_DELTA_LINE ? event.deltaY * WHEEL_LINE_PX : event.deltaY;
      cursor = { x: event.clientX, y: event.clientY };
      if (!frameRequest) frameRequest = requestAnimationFrame(flush);
    };
    frame.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      frame.removeEventListener('wheel', onWheel);
      cancelAnimationFrame(frameRequest);
    };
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
