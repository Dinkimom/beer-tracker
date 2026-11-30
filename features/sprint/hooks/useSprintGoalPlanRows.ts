'use client';

import { useQueries, useQueryClient } from '@tanstack/react-query';
import { useCallback, useMemo } from 'react';

import { useDemoPlannerBoardsQueryScope } from '@/features/board/demoPlannerBoardsQueryScope';
import { fetchQuarterlyPlan } from '@/lib/api/quarterlyPlans';
import { quartersOfWindow } from '@/lib/quarterlyPlans/quarterWeeks';
import { buildGoalPlanRowOptions, type SprintGoalPlanRow } from '@/lib/sprintGoals/sprintGoalPlanRow';

import { sprintGoalsQueryKey } from './sprintGoalManagementHelpers';
import { runEditGoalUpdate } from './useSprintGoalManagementHelpers';

/** Кэш строк плана для привязки целей; доска квартала сбрасывает его, когда сохраняет план. */
export const SPRINT_GOAL_PLAN_ROWS_QUERY_KEY = ['sprintGoalPlanRows'] as const;

/**
 * Планы кварталов, которые задевает спринт (на стыке — два, QK2). Кэш общий для целей спринта и режима
 * «по фичам»; `refetchOnMount: false` — читателю, которых на экране много (строки фич): хватит свежести кэша.
 */
export function useSprintQuarterPlans(
  sprintWindow: { endDate?: string; startDate?: string } | null,
  options: { refetchOnMount?: boolean } = {}
) {
  const startDate = sprintWindow?.startDate;
  const endDate = sprintWindow?.endDate;
  const forDemoPlanner = useDemoPlannerBoardsQueryScope();
  const refetchOnMount = options.refetchOnMount ?? true;
  const refs = useMemo(() => (startDate && endDate ? quartersOfWindow({ endDate, startDate }) : []), [endDate, startDate]);
  return useQueries({
    combine: (results) => ({
      plans: results.flatMap((result) => (result.data ? [result.data] : [])),
      ready: results.every((result) => !result.isPending),
    }),
    queries: refs.map((ref) => ({
      queryFn: async () => (await fetchQuarterlyPlan(ref)).plan,
      queryKey: [...SPRINT_GOAL_PLAN_ROWS_QUERY_KEY, forDemoPlanner ? 'demo' : 'live', ref.year, ref.quarter] as const,
      // По умолчанию запросы при монтировании не перечитываются, а строки плана меняют на доске квартала.
      refetchOnMount: refetchOnMount ? ('always' as const) : false,
      ...(refetchOnMount ? {} : { staleTime: 60_000 }),
    })),
  });
}

/**
 * Привязка целей спринта к строкам квартального плана (QG5): строки планов кварталов, которые задевает
 * спринт, и запись привязки. Планы перечитываются при открытии целей и после правки на доске квартала.
 */
export function useSprintGoalPlanRows(input: {
  boardId: number | null;
  sprintId: number | null;
  sprintWindow: { endDate?: string; startDate?: string } | null;
}) {
  const { boardId, sprintId } = input;
  const queryClient = useQueryClient();
  const forDemoPlanner = useDemoPlannerBoardsQueryScope();
  const plans = useSprintQuarterPlans(input.sprintWindow);
  const options = useMemo(() => buildGoalPlanRowOptions(plans.plans, boardId), [boardId, plans.plans]);

  const setPlanRow = useCallback(
    (goalType: 'delivery' | 'discovery', itemId: string, planRow: SprintGoalPlanRow | null) => {
      runEditGoalUpdate({
        itemId,
        queryClient,
        queryKey: sprintGoalsQueryKey(forDemoPlanner, sprintId, goalType),
        updates: { planRow },
      }).catch(() => undefined);
    },
    [forDemoPlanner, queryClient, sprintId]
  );

  return { options, ready: plans.ready, setPlanRow };
}
