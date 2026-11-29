'use client';

import { useSprintBeerScore } from '@/features/sprint/hooks/useSprintBeerScore';
import { STORAGE_KEYS } from '@/hooks/localStorage/storageKeys';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { markSprintResultsSeen, shouldAnnounceSprintResults } from '@/lib/sprintMetrics/sprintResultsMoment';
import { getPlannerNowMs } from '@/utils/plannerClock';

import { SprintResultsModal } from './SprintResultsModal';

const NONE_SEEN: number[] = [];

/** Момент выдачи: итоги недавно закрытого спринта открываются сами — один раз на спринт в этом браузере. */
export function SprintResultsMoment({
  boardId,
  sprintId,
}: {
  boardId: number | null | undefined;
  sprintId: number | null | undefined;
}) {
  const { data } = useSprintBeerScore(boardId, sprintId);
  const [seenSprintIds, setSeenSprintIds] = useLocalStorage<number[]>(STORAGE_KEYS.SPRINT_RESULTS_SEEN, NONE_SEEN);

  if (
    data == null ||
    sprintId == null ||
    !shouldAnnounceSprintResults({ nowMs: getPlannerNowMs(), response: data, seenSprintIds, sprintId })
  ) {
    return null;
  }
  return (
    <SprintResultsModal
      results={data}
      onClose={() => setSeenSprintIds((seen) => markSprintResultsSeen(seen, sprintId))}
    />
  );
}
