import { flushSync } from 'react-dom';

import { fitTaskCardTitleLineCounts } from './taskCardContentHelpers';

interface TitleFitJob {
  textEl: HTMLElement;
  wrapperEl: HTMLElement;
  onFitted: (lines: number) => void;
}

const pending = new Map<HTMLElement, TitleFitJob>();
let queued = false;

/**
 * Все запросы одного прохода (layout-эффекты одного коммита, один отчёт общего ResizeObserver) меряются
 * пачкой в микрозадаче — до отрисовки кадра. Число строк ставится синхронно: кадр не покажет запасной clamp.
 */
function flush(): void {
  queued = false;
  const jobs = [...pending.values()].filter((job) => job.wrapperEl.isConnected);
  pending.clear();
  if (jobs.length === 0) return;
  const fitted = fitTaskCardTitleLineCounts(jobs);
  flushSync(() => {
    jobs.forEach((job, index) => {
      const lines = fitted[index];
      if (lines != null) job.onFitted(lines);
    });
  });
}

/** Подогнать число строк названия карточки; повторный запрос той же карточки до замера заменяет прежний. */
export function requestTaskCardTitleFit(job: TitleFitJob): void {
  pending.set(job.wrapperEl, job);
  if (queued) return;
  queued = true;
  queueMicrotask(flush);
}

export function cancelTaskCardTitleFit(wrapperEl: HTMLElement): void {
  pending.delete(wrapperEl);
}
