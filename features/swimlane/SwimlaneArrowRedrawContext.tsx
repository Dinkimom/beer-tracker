'use client';

import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { useXarrow } from 'react-xarrows';

import { PLANNER_LOADING_OVERLAY_HIDDEN_EVENT } from '@/components/plannerLoadingOverlayEvents';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { PLANNER_ZOOM_CHANGE_EVENT, readPlannerZoom } from '@/lib/planner/plannerZoomAnchor';
import { DELAYS } from '@/utils/constants';

/** Один useXarrow на свимлейны внутри Xwrapper. */
export const SwimlaneArrowRedrawContext = createContext<(() => void) | null>(null);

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

export function SwimlaneXarrowRedrawProvider({ children }: { children: ReactNode }) {
  const rawRedraw = useLatestCallback(useXarrow());
  const layoutRef = useRef<HTMLDivElement>(null);
  const [redrawGeneration, setRedrawGeneration] = useState(0);
  const [arrowScale, setArrowScale] = useState(1);
  const stableRedraw = useCallback(() => {
    rawRedraw();
    setRedrawGeneration((g) => g + 1);
  }, [rawRedraw]);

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
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => stableRedraw(), DELAYS.ARROW_UPDATE);
    });
    observer.observe(el);
    // Смена масштаба доски не меняет размеров в её единицах — ResizeObserver молчит; стрелки — сразу, без паузы.
    const scroller = el.closest('.planner-board-scroll');
    setArrowScale(readPlannerZoom(el));
    // Стрелки перерисовываются в том же кадре, что и новый масштаб доски: иначе кадр они висят на старых местах
    // старой толщины и дёргаются. Масштаб ставится и из layout-эффекта (загрузка, «Сбросить»), где flushSync
    // нельзя, — поэтому в микрозадаче: она выполняется до отрисовки кадра, но уже вне рендера React.
    const onZoomChange = () => {
      queueMicrotask(() => {
        flushSync(() => {
          setArrowScale(readPlannerZoom(el));
          stableRedraw();
        });
      });
    };
    scroller?.addEventListener(PLANNER_ZOOM_CHANGE_EVENT, onZoomChange);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      scroller?.removeEventListener(PLANNER_ZOOM_CHANGE_EVENT, onZoomChange);
    };
  }, [stableRedraw]);

  return (
    <SwimlaneArrowRedrawContext.Provider value={stableRedraw}>
      <SwimlaneArrowRedrawGenerationContext.Provider value={redrawGeneration}>
        <SwimlaneArrowScaleContext.Provider value={arrowScale}>
          <div ref={layoutRef}>{children}</div>
        </SwimlaneArrowScaleContext.Provider>
      </SwimlaneArrowRedrawGenerationContext.Provider>
    </SwimlaneArrowRedrawContext.Provider>
  );
}
