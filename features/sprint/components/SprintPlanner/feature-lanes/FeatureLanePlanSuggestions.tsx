'use client';

import type { ExpectedPlanFeature } from '@/lib/quarterlyPlans/quarterlyPlanSprintFeatures';
import type { Task } from '@/types';

import { observer } from 'mobx-react-lite';
import { useMemo } from 'react';

import { Icon } from '@/components/Icon';
import { TextTooltip } from '@/components/TextTooltip';
import { useI18n } from '@/contexts/LanguageContext';
import { useSprintBoard } from '@/features/sprint/model/SprintBoardContext';
import { useFeatureLaneRoadmap } from '@/features/swimlane/hooks/useFeatureLaneRoadmap';
import { useFeatureLaneColumnUi } from '@/features/task/components/TaskCard/FeatureLaneCardUiContext';
import { intlLocaleFor } from '@/lib/i18n/model';
import { formatIsoDayMonth } from '@/lib/isoDateOnlyCalendar';
import { expectedPlanFeatures, titleKey } from '@/lib/quarterlyPlans/quarterlyPlanSprintFeatures';

/**
 * Строки роадмэпа, которые план ждёт в этом спринте, а на доске «по фичам» их нет. Клик ставит строку:
 * привязанную к трекеру — по её ключу, непривязанную — черновой строкой с названием из плана.
 */
export const FeatureLanePlanSuggestions = observer(function FeatureLanePlanSuggestions() {
  const { language, t } = useI18n();
  const { tasks } = useSprintBoard();
  const { convertBoardId, onAddFeatureRow, onAddFeatureRowFromExisting, rowTitleById } =
    useFeatureLaneColumnUi();
  const { plans, sprintWindow } = useFeatureLaneRoadmap();

  const expected = useMemo(() => {
    if (!sprintWindow) return [];
    const keys = new Set<string>();
    const draftTitles = new Set<string>();
    for (const task of tasks) {
      keys.add(task.id);
      if (task.parent?.key) keys.add(task.parent.key);
    }
    for (const [rowId, row] of rowTitleById) {
      keys.add(row.key ?? rowId);
      draftTitles.add(titleKey(row.title));
    }
    return expectedPlanFeatures(plans, convertBoardId, sprintWindow, { draftTitles, keys });
  }, [convertBoardId, plans, rowTitleById, sprintWindow, tasks]);

  if (expected.length === 0 || !onAddFeatureRow) {
    return null;
  }

  const add = (feature: ExpectedPlanFeature) => {
    if (feature.issueKey && onAddFeatureRowFromExisting) {
      // Строке нужны только ключ и название задачи; команда — обязательное поле типа, строка его не читает.
      const issue: Task = { id: feature.issueKey, link: '', name: feature.title, team: 'Web' };
      onAddFeatureRowFromExisting(issue).catch(() => undefined);
      return;
    }
    onAddFeatureRow(feature.title);
  };
  const locale = intlLocaleFor(language);

  return (
    <div
      className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 px-3 py-1.5"
      data-feature-plan-suggestions=""
    >
      <span className="shrink-0 text-xs text-ds-text-muted">
        {t('sprintPlanner.featureLanes.planSuggestionsLabel')}
      </span>
      {expected.map((feature) => (
        <TextTooltip
          key={feature.issueKey ?? feature.title}
          content={t('sprintPlanner.featureLanes.planSuggestionTooltip', {
            date: formatIsoDayMonth(feature.endDate, locale),
            direction: feature.directionTitle,
          })}
        >
          <button
            className="flex min-w-0 max-w-[18rem] cursor-pointer items-center gap-1 rounded-md border border-dashed border-gray-300 px-2 py-1 text-xs text-gray-700 transition-all duration-200 hover:bg-gray-100 active:scale-[0.98] active:bg-gray-200 dark:border-gray-500 dark:text-gray-200 dark:hover:bg-gray-700 dark:active:bg-gray-600"
            data-plan-suggestion={feature.issueKey ?? feature.title}
            type="button"
            onClick={() => add(feature)}
          >
            <Icon className="h-3.5 w-3.5 shrink-0" name="plus" />
            {feature.issueKey ? <span className="shrink-0 font-medium">{feature.issueKey}</span> : null}
            <span className="min-w-0 truncate">{feature.title}</span>
          </button>
        </TextTooltip>
      ))}
    </div>
  );
});
