'use client';

import type { GoalsListProps } from '@/features/sidebar/components/GoalsList';

import { Button } from '@/components/Button';
import { HeaderIconButton } from '@/components/HeaderIconButton';
import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';
import { GoalsList } from '@/features/sidebar/components/GoalsList';

/**
 * Цели спринта одного типа (delivery или discovery): заголовок, список с правкой и «Добавить цель».
 * Одна секция для сайдбара доски спринта и для целей спринта на доске квартала.
 * `first` — первая секция: без линии сверху.
 */
export function SprintGoalsSection({ first = false, ...list }: GoalsListProps & { first?: boolean }) {
  const { canEdit, checklistItems: items, goalType, tab } = list;
  const { t } = useI18n();
  const idle = canEdit && !tab.newGoalId && !tab.editingId;
  return (
    <>
      <div
        className={`flex flex-shrink-0 items-center gap-2 px-4 pt-4 ${first ? '' : 'border-t border-gray-200 dark:border-gray-700'}`}
      >
        <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
          {t(goalType === 'delivery' ? 'sidebar.goalsTab.deliveryGoalsHeading' : 'sidebar.goalsTab.discoveryGoalsHeading')}
        </h2>
        {idle && items.length === 0 && (
          <HeaderIconButton
            aria-label={t('sidebar.goalsTab.addGoalAria')}
            className="h-7 w-7"
            disabled={tab.isAdding}
            title={t('sidebar.goalsTab.addGoalAria')}
            type="button"
            onClick={tab.handleAddNewGoal}
          >
            <Icon className="h-4 w-4" name="plus" />
          </HeaderIconButton>
        )}
      </div>
      <div className="flex-shrink-0">
        <GoalsList {...list} />
      </div>
      {idle && items.length > 0 && (
        <div className={`flex-shrink-0 px-4 pt-1 ${first ? 'pb-2' : 'pb-4'}`}>
          <Button
            className="-mx-1.5 -my-0.5 h-auto min-h-0 gap-1.5 px-1.5 py-0.5 text-sm font-normal text-gray-600 hover:!bg-black/10 dark:text-gray-400 dark:hover:!bg-white/10 dark:hover:!text-gray-100"
            disabled={tab.isAdding}
            type="button"
            variant="ghost"
            onClick={tab.handleAddNewGoal}
          >
            <Icon className="h-4 w-4" name="plus" />
            {t('sidebar.goalsTab.addGoal')}
          </Button>
        </div>
      )}
    </>
  );
}
