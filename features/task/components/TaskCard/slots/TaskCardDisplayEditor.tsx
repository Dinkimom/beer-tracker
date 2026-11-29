'use client';

import { Button } from '@/components/Button';
import { useI18n } from '@/contexts/LanguageContext';
import { useCommitTaskCardSlotLayout } from '@/hooks/useLocalStorage';
import { usePlannerTrackerFields } from '@/hooks/usePlannerTrackerFields';
import {
  defaultTaskCardSlotLayout,
  taskCardSlotLayoutsEqual,
  type TaskCardBoard,
} from '@/lib/taskCard/taskCardSlots';

import { TaskCardDisplaySettingsPanel } from './TaskCardDisplaySettingsPanel';

/**
 * Настройка отображения карточки задачи для доски: поля трекера, раскладка слотов и сброс к умолчанию.
 * Одно содержимое для окна с доски («Слои») и экрана в настройках.
 */
export function TaskCardDisplayEditor({ board = 'swimlane' }: { board?: TaskCardBoard }) {
  const { t } = useI18n();
  const { commit, layout } = useCommitTaskCardSlotLayout(board);
  const trackerFields = usePlannerTrackerFields();

  return (
    <TaskCardDisplaySettingsPanel
      board={board}
      fields={trackerFields.fields}
      fieldsStatus={trackerFields.status}
      hintAction={
        <Button
          className="shrink-0"
          disabled={taskCardSlotLayoutsEqual(layout, defaultTaskCardSlotLayout(board))}
          title={t('settings.planningTab.cardSlots.resetHint')}
          variant="outline"
          onClick={() => {
            commit(defaultTaskCardSlotLayout(board));
          }}
        >
          {t('settings.planningTab.cardSlots.reset')}
        </Button>
      }
      layout={layout}
      organizationId={trackerFields.organizationId}
      onChange={commit}
    />
  );
}
