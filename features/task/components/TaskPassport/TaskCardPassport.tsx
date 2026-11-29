'use client';

import type { Task } from '@/types';
import type { ReactElement } from 'react';

import { observer } from 'mobx-react-lite';

import { useI18n } from '@/contexts/LanguageContext';
import { TaskPassportTooltip } from '@/features/task/components/TaskPassport/TaskPassportTooltip';
import { getTaskTrackerDisplayKey } from '@/features/task/utils/taskUtils';
import { useRootStore } from '@/lib/layers';

/** Долгое наведение: по карточкам водят курсором, пока целятся перетащить. */
const CARD_PASSPORT_DELAY_MS = 1000;

interface TaskCardPassportProps {
  children: ReactElement;
  /** Карточка не занята жестом: её не тащат, не меняют длину, не связывают. */
  enabled: boolean;
  task: Task;
}

/**
 * Сводка задачи у карточки дорожки. При долгом наведении под карточкой появляется кнопка «Подробнее»,
 * сводка — по нажатию: окно на каждой карточке под курсором было бы шумом. Остальные условия
 * (инструмент, открытое меню, вид карточки) — в сторе (`tools.cardPassportAllowed`).
 */
export const TaskCardPassport = observer(function TaskCardPassport({
  children,
  enabled,
  task,
}: TaskCardPassportProps) {
  const { t } = useI18n();
  const { sprintPlannerUi } = useRootStore();

  return (
    <TaskPassportTooltip
      behindButton
      delayMs={CARD_PASSPORT_DELAY_MS}
      disabled={!enabled || !sprintPlannerUi.tools.cardPassportAllowed(task)}
      hint={t('taskPassport.openHint')}
      issueKey={getTaskTrackerDisplayKey(task)}
      knownTask={task}
      side="bottom"
    >
      {children}
    </TaskPassportTooltip>
  );
});
