import { useLayoutEffect } from 'react';

/**
 * Пишет высоту `source` в CSS-переменную на `target` и обновляет её при ресайзе. Так стеклянная панель
 * контролов лежит поверх доски, а доска отступает под неё и липнет к её нижнему краю.
 */
/** Пока атрибут стоит на цели, высота в переменную не пишется. */
export const HEIGHT_VAR_FROZEN_ATTR = 'data-height-var-frozen';

export function useHeightCssVar(target: HTMLElement | null, source: HTMLElement | null, name: string) {
  useLayoutEffect(() => {
    if (!target || !source) return undefined;
    const apply = () => {
      // Цель просит не трогать переменную (жест масштаба доски: высоту в конце жеста она ставит сама).
      if (target.hasAttribute(HEIGHT_VAR_FROZEN_ATTR)) return;
      // Дробная высота, без округления offsetHeight: при смене масштаба доски `PlannerBoardZoom` ставит её сам,
      // в том же кадре, что и масштаб, и наблюдатель потом пишет то же число — доска не вздрагивает.
      target.style.setProperty(name, `${source.getBoundingClientRect().height}px`);
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(source);
    return () => observer.disconnect();
  }, [name, source, target]);
}
