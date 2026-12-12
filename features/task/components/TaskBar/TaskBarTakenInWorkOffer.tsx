'use client';

import { observer } from 'mobx-react-lite';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';
import {
  CARD_FLOATING_TOOLBAR_CONFIRM_BUTTON_CLASS,
  CardFloatingToolbar,
  handleCardFloatingToolbarActionClick,
} from '@/features/context-menu/components/CardFloatingToolbar';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';

interface TaskBarTakenInWorkOfferProps {
  /** Карточку тянут — капсула не нужна. */
  hidden: boolean;
  /** Карточка предложения агента призраком «мимо доски» не бывает. */
  planPatchGhost: boolean;
  taskId: string;
  onAdded: () => void;
}

/**
 * Капсула под призраком задачи, которую взяли в работу мимо доски: подпись, почему карточка
 * прозрачная, и кнопка «в план». Какие задачи — призраки, решает модель (`board.takenOutsidePlan`).
 */
export const TaskBarTakenInWorkOffer = observer(function TaskBarTakenInWorkOffer({
  hidden,
  onAdded,
  planPatchGhost,
  taskId,
}: TaskBarTakenInWorkOfferProps) {
  const { t } = useI18n();
  const board = useSprintBoard();
  if (hidden || planPatchGhost || !board.takenOutsidePlan.has(taskId)) {
    return null;
  }
  return (
    <CardFloatingToolbar data-taken-in-work-offer="">
      <span className="inline-flex h-6 shrink-0 items-center gap-1 px-1 text-[11px] font-medium text-gray-700 dark:text-gray-200">
        {t('sprintPlanner.swimlane.takenInWork.label')}
      </span>
      <Button
        aria-label={t('sprintPlanner.swimlane.takenInWork.add')}
        className={CARD_FLOATING_TOOLBAR_CONFIRM_BUTTON_CLASS}
        title={t('sprintPlanner.swimlane.takenInWork.add')}
        type="button"
        variant="ghost"
        onClick={(event) =>
          handleCardFloatingToolbarActionClick(event, () => {
            if (board.addTakenToPlan(taskId)) onAdded();
          })
        }
        onPointerDown={(event) => event.stopPropagation()}
      >
        <Icon className="h-3.5 w-3.5" name="plan-add" />
      </Button>
    </CardFloatingToolbar>
  );
});
