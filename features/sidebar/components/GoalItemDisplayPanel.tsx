'use client';

import type { GoalItemActions } from './GoalItem';
import type { ChecklistItem } from '@/types/tracker';

import { HeaderIconButton } from '@/components/HeaderIconButton';
import { Icon } from '@/components/Icon';
import { wrapWithTextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';

import {
  canGoalItemInteract,
  goalItemDisplayText,
  goalItemDisplayTextClassName,
} from './goalItemDisplayPanelHelpers';

interface GoalItemDisplayPanelProps {
  actions: GoalItemActions;
  index?: number;
  isUpdating: boolean;
  item: ChecklistItem;
}

/** Текст цели с кнопками «править» и «удалить» по наведению; клик по тексту начинает правку. */
export function GoalItemDisplayPanel({ actions, index, isUpdating, item }: GoalItemDisplayPanelProps) {
  const { t } = useI18n();
  const { onDelete, onStartEdit } = actions;
  const canInteract = canGoalItemInteract(actions.canEdit, isUpdating);

  return (
    <>
      {wrapWithTextTooltip(
      <span
        className={goalItemDisplayTextClassName(item, canInteract)}
        onClick={() => {
          if (canInteract) {
            onStartEdit();
          }
        }}
      >
        {goalItemDisplayText(index, item.text)}
      </span>,
        canInteract ? t('sidebar.goalItem.clickToEdit') : undefined
      )}
      {canInteract ? (
        <div className="flex shrink-0 gap-1 opacity-0 transition-opacity group-hover:opacity-100">
          <HeaderIconButton
            aria-label={t('sidebar.goalItem.editAria')}
            className="h-8 w-8 text-gray-400 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900/30 dark:hover:text-blue-400"
            title={t('sidebar.goalItem.editTitle')}
            type="button"
            onClick={onStartEdit}
          >
            <Icon className="h-4 w-4" name="edit" />
          </HeaderIconButton>
          <HeaderIconButton
            aria-label={t('sidebar.goalItem.deleteAria')}
            className="h-8 w-8 text-gray-400 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900/30 dark:hover:text-red-400"
            title={t('sidebar.goalItem.deleteTitle')}
            type="button"
            onClick={onDelete}
          >
            <Icon className="h-4 w-4" name="trash" />
          </HeaderIconButton>
        </div>
      ) : null}
      {isUpdating ? (
        <div className="flex items-center flex-shrink-0">
          <Icon className="animate-spin h-4 w-4 text-gray-400 dark:text-gray-500" name="spinner" />
        </div>
      ) : null}
    </>
  );
}
