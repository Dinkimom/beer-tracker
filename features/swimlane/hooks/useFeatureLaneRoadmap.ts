'use client';

import { useMemo } from 'react';

import { useSprintQuarterPlans } from '@/features/sprint/hooks/useSprintGoalPlanRows';
import { useFeatureLaneColumnUi } from '@/features/task/components/TaskCard/FeatureLaneCardUiContext';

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
