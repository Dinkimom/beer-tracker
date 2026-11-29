import type { SprintTab } from '@/components/PageHeader';

import { useCallback } from 'react';

import { useSelectedBoardStorage, useSelectedSprintStorage } from '@/hooks/useLocalStorage';
import { useProductTenantOrganizations } from '@/hooks/useProductTenantOrganizations';

import {
  canonicalPlannerUrl,
  resolvePlannerQueryBoardId,
  resolveShowFullScreenLoading,
  resolveSprintDataErrorMessage,
  selectedSprintDisplayName,
} from './mainPageClientHelpers';
import { type MainPageShell, useMainPageClientRedirects } from './useMainPageClientRedirects';
import { useMainPageSprintBundle } from './useMainPageSprintBundle';

export function useMainPageClientData({
  activeTab,
  boardsLoading,
  boardSwitchPending,
  deepLink,
  getBoardById,
  isMounted,
  myTeamBoardId,
  pathname,
  router,
  searchParamsKey,
  t,
}: MainPageShell & {
  activeTab: SprintTab;
  boardSwitchPending: boolean;
  t: (key: string) => string;
}) {
  const [storedBoardId, setSelectedBoardId] = useSelectedBoardStorage();
  const [storedSprintId, setSelectedSprintIdState] = useSelectedSprintStorage();
  const queryBoardId = resolvePlannerQueryBoardId({
    boardsLoading,
    getBoardById,
    selectedBoardId: storedBoardId,
  });
  const querySprintId = queryBoardId != null ? storedSprintId : null;

  const sprintBundle = useMainPageSprintBundle({
    activeTab,
    selectedBoardId: queryBoardId,
    selectedSprintId: querySprintId,
  });
  const {
    positionsPending,
    reloadTasksMutation,
    sprintInfo,
    sprints,
    sprintsError,
    sprintsLoading,
    tasks,
    tasksError,
    tasksLoading,
    tasksPending,
  } = sprintBundle;
  const effectiveSprintId = querySprintId ?? deepLink?.sprintId ?? null;
  const selectedSprintFromList = sprints.find((s) => s.id === effectiveSprintId);
  const selectedSprintName = selectedSprintDisplayName(selectedSprintFromList, sprintInfo);

  useMainPageClientRedirects({
    boardsLoading,
    deepLink,
    getBoardById,
    isMounted,
    myTeamBoardId,
    pathname,
    router,
    searchParamsKey,
    selectedBoardId: storedBoardId,
    selectedSprintId: storedSprintId,
    setSelectedBoardId,
    setSelectedSprintIdState,
    sprints,
  });

  const productTenant = useProductTenantOrganizations();

  const error = resolveSprintDataErrorMessage({
    sprintsError,
    tasksError,
    t,
  });

  const showFullScreenLoading = resolveShowFullScreenLoading({
    activeTab,
    boardsLoading,
    boardSwitchPending,
    isMounted,
    positionsPending,
    selectedBoardId: queryBoardId,
    selectedSprintId: querySprintId,
    sprintsLoading,
    tasksPending,
  });

  const handleSprintChange = useCallback(
    (sprintId: number | null) => {
      setSelectedSprintIdState(sprintId);
      if (queryBoardId != null && sprintId != null) {
        router.replace(canonicalPlannerUrl(queryBoardId, sprintId, searchParamsKey), { scroll: false });
      }
    },
    [setSelectedSprintIdState, queryBoardId, router, searchParamsKey]
  );

  return {
    error,
    goalTaskIds: tasks.filter((task) => task.type === 'goal').map((task) => task.id),
    loading: tasksLoading,
    productTenant,
    reloadTasksMutation,
    selectedBoardId: queryBoardId,
    selectedSprintId: querySprintId,
    selectedSprintName,
    setSelectedBoardId,
    setSelectedSprintId: setSelectedSprintIdState,
    showFullScreenLoading,
    sprintInfo,
    sprints,
    sprintsLoading,
    tasks,
    tasksPending,
    handleSprintChange,
  };
}
