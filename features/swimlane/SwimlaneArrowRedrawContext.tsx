'use client';

import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useXarrow } from 'react-xarrows';

import { PLANNER_LOADING_OVERLAY_HIDDEN_EVENT } from '@/components/plannerLoadingOverlayEvents';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { observeLayoutSize } from '@/lib/planner/observeLayoutSize';
import { PLANNER_ZOOM_CHANGE_EVENT, PLANNER_ZOOM_GESTURE_EVENT, readPlannerZoom } from '@/lib/planner/plannerZoomAnchor';
import { DELAYS } from '@/utils/constants';

/** Один useXarrow на свимлейны внутри Xwrapper. */
export const SwimlaneArrowRedrawContext = createContext<(() => void) | null>(null);

/**
 * Спрятать стрелки, пока меняется размер (ресайз карточки): возвращает «отпустить». Когда отпущены все,
 * стрелки перерисовываются один раз и показываются снова.
 */
export const SwimlaneArrowSuspendContext = createContext<(() => () => void) | null>(null);

/**
 * Инкремент при каждом requestRedraw — чтобы стрелки пересчитали стороны
 * по DOM (updateXarrow сам по себе не ре-рендерит React).
 */
export const SwimlaneArrowRedrawGenerationContext = createContext(0);

/**
 * Масштаб доски, уже поставленный в раскладку. Слой стрелок рисуется в px экрана (обратный масштаб), поэтому
 * толщину линий и наконечников стрелки умножают на него сами — иначе при уменьшении доски они не уменьшаются.
 */
export const SwimlaneArrowScaleContext = createContext(1);

/** На обёртке: слои стрелок (`[data-arrow-layer]`) скрыты, см. globals.css. */
const ARROWS_HIDDEN_ATTR = 'data-arrows-hidden';

/**
 * Сколько масштаб должен простоять, чтобы стрелки вернулись. Жест масштаба ставится в раскладку после
 * паузы в 150 мс, а медленный щипок тачпада или колесо с остановками — это несколько таких «концов» подряд:
 * без запаса стрелки пересчитывались бы и мигали после каждого.
 */
const ZOOM_SETTLE_MS = 400;

export function SwimlaneXarrowRedrawProvider({ children }: { children: ReactNode }) {
  const rawRedraw = useLatestCallback(useXarrow());
  const layoutRef = useRef<HTMLDivElement>(null);
  const [redrawGeneration, setRedrawGeneration] = useState(0);
  const [arrowScale, setArrowScale] = useState(1);
  const stableRedraw = useCallback(() => {
    rawRedraw();
    setRedrawGeneration((g) => g + 1);
  }, [rawRedraw]);

  const holdsRef = useRef(0);
  const showFrameRef = useRef(0);
  /**
   * Прячет стрелки сразу, без рендера. Отпустили последнего — в ближайшем кадре один пересчёт по готовой
   * раскладке (с новым масштабом) и показ в том же кадре: пока размер меняется, стрелки не считаются.
   */
  const suspendArrows = useCallback(() => {
    holdsRef.current += 1;
    cancelAnimationFrame(showFrameRef.current);
    layoutRef.current?.setAttribute(ARROWS_HIDDEN_ATTR, '');
    let released = false;
    return () => {
      if (released) return;
      released = true;
      holdsRef.current -= 1;
      if (holdsRef.current > 0) return;
      cancelAnimationFrame(showFrameRef.current);
      showFrameRef.current = requestAnimationFrame(() => {
        const el = layoutRef.current;
        if (!el || holdsRef.current > 0) return;
        flushSync(() => {
          setArrowScale(readPlannerZoom(el));
          stableRedraw();
        });
        el.removeAttribute(ARROWS_HIDDEN_ATTR);
      });
    };
  }, [stableRedraw]);

  useEffect(() => () => cancelAnimationFrame(showFrameRef.current), []);

  useEffect(() => {
    window.addEventListener(PLANNER_LOADING_OVERLAY_HIDDEN_EVENT, stableRedraw);
    return () => {
      window.removeEventListener(PLANNER_LOADING_OVERLAY_HIDDEN_EVENT, stableRedraw);
    };
  }, [stableRedraw]);

  useEffect(() => {
    const el = layoutRef.current;
    if (!el) return;
    let timer = 0;
    // Доли пикселя после смены масштаба — не изменение: перерисовку в конце жеста делает suspendArrows.
    const stopObserving = observeLayoutSize(el, () => {
      window.clearTimeout(timer);
      // Стрелки скрыты — их и так пересчитают один раз при показе.
      if (holdsRef.current > 0) return;
      timer = window.setTimeout(() => stableRedraw(), DELAYS.ARROW_UPDATE);
    });
    const scroller = el.closest('.planner-board-scroll');
    setArrowScale(readPlannerZoom(el));
    // Масштаб меняется (жест, кнопки, клавиши, «Сбросить», загрузка): стрелки скрыты с первого шага и
    // возвращаются одним пересчётом, когда масштаб простоял ZOOM_SETTLE_MS.
    let releaseZoom: (() => void) | null = null;
    let gestureActive = false;
    let settleTimer = 0;
    const holdForZoom = () => {
      window.clearTimeout(settleTimer);
      releaseZoom ??= suspendArrows();
    };
    const settleLater = () => {
      window.clearTimeout(settleTimer);
      settleTimer = window.setTimeout(() => {
        if (gestureActive) return;
        releaseZoom?.();
        releaseZoom = null;
      }, ZOOM_SETTLE_MS);
    };
    const onGesture = (event: Event) => {
      gestureActive = (event as CustomEvent<boolean>).detail;
      if (gestureActive) holdForZoom();
      else settleLater();
    };
    const onZoomChange = () => {
      holdForZoom();
      if (!gestureActive) settleLater();
    };
    scroller?.addEventListener(PLANNER_ZOOM_GESTURE_EVENT, onGesture);
    scroller?.addEventListener(PLANNER_ZOOM_CHANGE_EVENT, onZoomChange);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(settleTimer);
      stopObserving();
      releaseZoom?.();
      scroller?.removeEventListener(PLANNER_ZOOM_GESTURE_EVENT, onGesture);
      scroller?.removeEventListener(PLANNER_ZOOM_CHANGE_EVENT, onZoomChange);
    };
  }, [stableRedraw, suspendArrows]);

  return (
    <SwimlaneArrowRedrawContext.Provider value={stableRedraw}>
      <SwimlaneArrowSuspendContext.Provider value={suspendArrows}>
        <SwimlaneArrowRedrawGenerationContext.Provider value={redrawGeneration}>
          <SwimlaneArrowScaleContext.Provider value={arrowScale}>
            <div ref={layoutRef}>{children}</div>
          </SwimlaneArrowScaleContext.Provider>
        </SwimlaneArrowRedrawGenerationContext.Provider>
      </SwimlaneArrowSuspendContext.Provider>
    </SwimlaneArrowRedrawContext.Provider>
  );
}
