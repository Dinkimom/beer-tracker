'use client';

import { createContext, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useXarrow } from 'react-xarrows';

import { PLANNER_LOADING_OVERLAY_HIDDEN_EVENT } from '@/components/plannerLoadingOverlayEvents';
import { useLatestCallback } from '@/hooks/useLatestCallback';
import { PLANNER_ZOOM_CHANGE_EVENT } from '@/lib/planner/plannerZoomAnchor';
import { DELAYS } from '@/utils/constants';

/** Один useXarrow на свимлейны внутри Xwrapper. */
export const SwimlaneArrowRedrawContext = createContext<(() => void) | null>(null);

/**
 * Инкремент при каждом requestRedraw — чтобы стрелки пересчитали стороны
 * по DOM (updateXarrow сам по себе не ре-рендерит React).
 */
export const SwimlaneArrowRedrawGenerationContext = createContext(0);

export function SwimlaneXarrowRedrawProvider({ children }: { children: ReactNode }) {
  const rawRedraw = useLatestCallback(useXarrow());
  const layoutRef = useRef<HTMLDivElement>(null);
  const [redrawGeneration, setRedrawGeneration] = useState(0);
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
    scroller?.addEventListener(PLANNER_ZOOM_CHANGE_EVENT, stableRedraw);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      scroller?.removeEventListener(PLANNER_ZOOM_CHANGE_EVENT, stableRedraw);
    };
  }, [stableRedraw]);

  return (
    <SwimlaneArrowRedrawContext.Provider value={stableRedraw}>
      <SwimlaneArrowRedrawGenerationContext.Provider value={redrawGeneration}>
        <div ref={layoutRef}>{children}</div>
      </SwimlaneArrowRedrawGenerationContext.Provider>
    </SwimlaneArrowRedrawContext.Provider>
  );
}
