'use client';

import { useQuery } from '@tanstack/react-query';

import { useDemoPlannerBoardsQueryScope } from '@/features/board/demoPlannerBoardsQueryScope';
import { fetchSprintScore } from '@/lib/api/sprints';

/** Пока сервер считает факты спринта (`state: 'pending'`), запрос повторяется. */
const PENDING_REFETCH_MS = 3000;

/** Пивскор спринта; ключ начинается с `sprintScore` + спринт — его сбрасывают отметки целей. */
export function useSprintBeerScore(boardId: number | null | undefined, sprintId: number | null | undefined) {
  const forDemoPlanner = useDemoPlannerBoardsQueryScope();
  const enabled = boardId != null && boardId > 0 && sprintId != null && sprintId > 0;
  return useQuery({
    queryKey: forDemoPlanner
      ? (['sprintScore', 'demo', sprintId, boardId] as const)
      : (['sprintScore', sprintId, boardId] as const),
    queryFn: () => fetchSprintScore(sprintId ?? 0, boardId ?? 0),
    staleTime: 5 * 60 * 1000,
    enabled,
    refetchInterval: (query) => (query.state.data?.state === 'pending' ? PENDING_REFETCH_MS : false),
  });
}
