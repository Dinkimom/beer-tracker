'use client';

import { useMemo } from 'react';

import { useSprintQuarterPlans } from '@/features/sprint/hooks/useSprintGoalPlanRows';
import { useFeatureLaneColumnUi } from '@/features/task/components/TaskCard/FeatureLaneCardUiContext';
import { planTermOfFeature, type FeaturePlanTerm } from '@/lib/quarterlyPlans/quarterlyPlanSprintFeatures';

/**
 * Планы кварталов спринта для режима «по фичам» и его окно. Вне режима спринтов в контексте нет —
 * запросов тоже нет. Подписка на общий кэш Query: читают и шапки строк, и подсказки «добавить фичу».
 */
export function useFeatureLaneRoadmap() {
  const { selectedSprintId, sprints } = useFeatureLaneColumnUi();
  const sprint = sprints.find((item) => item.id === selectedSprintId);
  const startDate = sprint?.startDate;
  const endDate = sprint?.endDate;
  const sprintWindow = useMemo(
    () => (startDate && endDate ? { endDate, startDate } : null),
    [endDate, startDate]
  );
  const { plans } = useSprintQuarterPlans(sprintWindow, { refetchOnMount: false });
  return { plans, sprintWindow };
}

/**
 * Срок строки фичи по роадмэпу: строка плана находится по ключу фичи (QK11). Не строка фичи, ключа или
 * строки плана нет — null. Читают шапка строки и отметка срока на сетке.
 */
export function useFeatureLanePlanTerm(rowId: string): FeaturePlanTerm | null {
  const featureKey = useFeatureLaneColumnUi().rowTitleById.get(rowId)?.key;
  const { plans, sprintWindow } = useFeatureLaneRoadmap();
  return useMemo(
    () => (featureKey && sprintWindow ? planTermOfFeature(plans, featureKey, sprintWindow) : null),
    [featureKey, plans, sprintWindow]
  );
}
