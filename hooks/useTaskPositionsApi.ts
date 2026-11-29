'use client';

import type { GetTaskInfoFn } from '@/lib/layers/data/taskPositionsTypes';
import type { MutableRefObject } from 'react';

import { useEffect } from 'react';

import { useDataSyncAssigneesStorage } from '@/hooks/useLocalStorage';
import { useRootStore } from '@/lib/layers';

export type { GetTaskInfoFn } from '@/lib/layers/data/taskPositionsTypes';

/**
 * Позиции задач на спринте живут в MobX `TaskPositionsStore` (`board.positions`): хук загружает спринт
 * и передаёт стору настройку синхронизации исполнителей и сведения о задачах.
 */
export function useTaskPositionsApi(
  sprintId: number | null,
  getTaskInfo?: GetTaskInfoFn | MutableRefObject<GetTaskInfoFn | undefined>
): void {
  const { taskPositions: positionsStore } = useRootStore();
  const [syncAssignees] = useDataSyncAssigneesStorage();

  useEffect(() => {
    positionsStore.setSyncAssigneesFlag(syncAssignees);
  }, [syncAssignees, positionsStore]);

  useEffect(() => {
    positionsStore.setResolveGetTaskInfo(() => {
      if (typeof getTaskInfo === 'function') {
        return getTaskInfo;
      }
      return getTaskInfo?.current;
    });
  }, [getTaskInfo, positionsStore]);

  useEffect(() => {
    positionsStore.loadSprint(sprintId).then(() => {
      /* ошибки и stale-ответы обрабатываются в TaskPositionsStore.loadSprint */
    });
  }, [positionsStore, sprintId]);

}
