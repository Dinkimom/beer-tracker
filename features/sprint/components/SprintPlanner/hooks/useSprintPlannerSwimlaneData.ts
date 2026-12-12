import type { SprintBoard } from '@/features/sprint/model/SprintBoard';
import type { Task } from '@/types';
import type { ChangelogEntry, IssueComment } from '@/types/tracker';

import { useEffect, useMemo } from 'react';

import { isPlannerNonTrackerCard } from '@/lib/planner/plannerCardKind';

import { useTaskChangelogs } from './useTaskChangelogs';

interface UseSprintPlannerSwimlaneDataParams {
  allTasksForDrag: Task[];
  board: SprintBoard;
  swimlaneFactTimelineEnabled: boolean;
}

/** Длительности, changelog и комментарии по задачам для таймлайна факта под свимлейном. */
export function useSprintPlannerSwimlaneData({
  allTasksForDrag,
  board,
  swimlaneFactTimelineEnabled,
}: UseSprintPlannerSwimlaneDataParams) {
  // Факт выключен — история нужна только призракам задач, взятых в работу мимо доски: когда их взяли.
  const takenOutsidePlanKey = [...board.takenOutsidePlan.keys()].sort().join(',');
  const swimlaneChangelogTaskIds = useMemo(() => {
    if (!swimlaneFactTimelineEnabled) {
      return takenOutsidePlanKey ? takenOutsidePlanKey.split(',') : [];
    }
    // Локальный черновик quick-add не имеет changelog в трекере; его id не должен
    // попадать в queryKey — иначе React Query сбрасывает кэш и таймлайны факта мигают.
    return allTasksForDrag
      .filter((task) => !isPlannerNonTrackerCard(task))
      .map((task) => task.id);
  }, [swimlaneFactTimelineEnabled, allTasksForDrag, takenOutsidePlanKey]);

  const { data: swimlaneChangelogsData } = useTaskChangelogs(swimlaneChangelogTaskIds);
  const statusHistory = swimlaneChangelogsData?.durations;
  useEffect(() => {
    if (statusHistory) board.setStatusHistory(statusHistory);
  }, [board, statusHistory]);
  return {
    swimlaneTaskChangelogsMap:
      swimlaneChangelogsData?.changelogs ?? new Map<string, ChangelogEntry[]>(),
    swimlaneTaskDurationsMap: swimlaneChangelogsData?.durations ?? new Map(),
    swimlaneTaskIssueCommentsMap:
      swimlaneChangelogsData?.comments ?? new Map<string, IssueComment[]>(),
  };
}
