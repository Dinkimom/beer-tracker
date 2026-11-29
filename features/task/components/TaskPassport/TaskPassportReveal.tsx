'use client';

import type { Task } from '@/types';

import { useLayoutEffect, useRef, useState } from 'react';

import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';
import { TaskPassport } from '@/features/task/components/TaskPassport/TaskPassport';

const REVEAL_MS = 220;
const REVEAL_EASING = 'cubic-bezier(0.2, 0, 0, 1)';

/**
 * Сводка задачи за кнопкой: под карточкой сначала появляется только «Подробнее», сводка — по нажатию.
 * Так наведение не заваливает доску окнами, а посмотреть поля можно без перехода в панель задачи.
 * Плашка вырастает из кнопки до размера сводки, содержимое проявляется — без резкой подмены.
 * Монтируется при показе подсказки, поэтому следующая карточка снова начинает с кнопки.
 */
export function TaskPassportReveal({ hint, task }: { hint?: string; task: Task }) {
  const { t } = useI18n();
  const [revealed, setRevealed] = useState(false);
  const shellRef = useRef<HTMLDivElement>(null);
  const buttonSizeRef = useRef<{ height: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const shell = shellRef.current;
    const from = buttonSizeRef.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!revealed || !shell || !from || reducedMotion || typeof shell.animate !== 'function') {
      return undefined;
    }
    const to = shell.getBoundingClientRect();
    const timing = { duration: REVEAL_MS, easing: REVEAL_EASING };
    const grow = shell.animate(
      [
        { height: `${from.height}px`, width: `${from.width}px` },
        { height: `${to.height}px`, width: `${to.width}px` },
      ],
      timing
    );
    const fade = shell.firstElementChild?.animate([{ opacity: 0 }, { opacity: 1 }], timing);
    return () => {
      grow.cancel();
      fade?.cancel();
    };
  }, [revealed]);

  return (
    <div ref={shellRef} className="overflow-hidden rounded-lg">
      {revealed ? (
        <TaskPassport hint={hint} task={task} />
      ) : (
        <button
          className="flex cursor-pointer items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 active:bg-gray-200 dark:text-gray-200 dark:hover:bg-gray-700 dark:hover:text-gray-50 dark:active:bg-gray-600"
          data-testid="task-passport-reveal"
          type="button"
          onClick={() => {
            const rect = shellRef.current?.getBoundingClientRect();
            buttonSizeRef.current = rect ? { height: rect.height, width: rect.width } : null;
            setRevealed(true);
          }}
        >
          {t('taskPassport.show')}
          <Icon className="h-3.5 w-3.5 shrink-0" name="chevron-down" />
        </button>
      )}
    </div>
  );
}
