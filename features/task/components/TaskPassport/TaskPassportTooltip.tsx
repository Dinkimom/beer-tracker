'use client';

import type { Anchor, Task } from '@/types';
import type { ReactElement } from 'react';

import { TextTooltip } from '@/components/TextTooltip';
import { FLOATING_TOOLTIP_GLASS_SHELL } from '@/features/context-menu/contextMenuClasses';
import { TaskPassportTooltipContent } from '@/features/task/components/TaskPassport/TaskPassportTooltipContent';

interface TaskPassportTooltipProps {
  /** Под карточкой сначала кнопка «Подробнее», сводка — по нажатию на неё. */
  behindButton?: boolean;
  children: ReactElement;
  /** Задержка показа, мс. У ключа в ленте — короче, у карточки на доске — длиннее: по ней водят курсором. */
  delayMs: number;
  disabled?: boolean;
  /** Строка под сводкой: что сделать, чтобы открыть задачу. */
  hint?: string;
  issueKey: string;
  /** Задача, если уже загружена; иначе — запрос по ключу при показе. */
  knownTask: Task | null;
  side: Anchor;
}

/** Паспорт задачи при наведении: сразу — на ключ в ленте истории, за кнопкой — на карточку дорожки. */
export function TaskPassportTooltip({
  behindButton = false,
  children,
  delayMs,
  disabled = false,
  hint,
  issueKey,
  knownTask,
  side,
}: TaskPassportTooltipProps) {
  return (
    <TextTooltip
      align="start"
      content={
        <TaskPassportTooltipContent
          behindButton={behindButton}
          hint={hint}
          issueKey={issueKey}
          knownTask={knownTask}
        />
      }
      contentClassName={FLOATING_TOOLTIP_GLASS_SHELL}
      delayDuration={delayMs}
      disabled={disabled}
      // До кнопки нужно доехать курсором и нажать её.
      interactive={behindButton}
      side={side}
      // Пока сводка одной карточки открыта, соседняя показывает свою сразу.
      skipDelayDuration={300}
    >
      {children}
    </TextTooltip>
  );
}
