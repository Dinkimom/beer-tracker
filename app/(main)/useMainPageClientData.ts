import type { SprintTab } from '@/components/PageHeader';
import type { SprintListItem } from '@/types/tracker';

import { useCallback } from 'react';

import { useSprints } from '@/features/sprint/hooks/useSprints';
import { useSelectedBoardStorage, useSelectedSprintStorage } from '@/hooks/useLocalStorage';
import { useProductTenantOrganizations } from '@/hooks/useProductTenantOrganizations';

import {
  canonicalPlannerUrl,
  resolvePlannerBoard,
  resolvePlannerSprint,
  resolveShowFullScreenLoading,
  resolveSprintDataErrorMessage,
  selectedSprintDisplayName,
} from './mainPageClientHelpers';
import { type MainPageShell, useMainPageClientRedirects } from './useMainPageClientRedirects';
import { useMainPageSprintBundle } from './useMainPageSprintBundle';

const NO_SPRINTS: SprintListItem[] = [];

export function useMainPageClientData({
  activeTab,
  boardsLoading,
  boardSwitchPending,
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
  // Хранилище браузера — память о последнем открытом, а не источник выбора: доску и спринт называет адрес.
  const [storedBoardId, setSelectedBoardId] = useSelectedBoardStorage();
  const [storedSprintId, setSelectedSprintIdState] = useSelectedSprintStorage();
  const { boardId: queryBoardId, needsBoardPick } = resolvePlannerBoard({
    boardsLoading,
    getBoardById,
    myTeamBoardId,
    pathname,
    storedBoardId,
  });
  const { data: boardSprints } = useSprints(queryBoardId);
  const querySprintId = resolvePlannerSprint({
    boardId: queryBoardId,
    pathname,
    sprints: boardSprints ?? NO_SPRINTS,
    storedBoardId,
    storedSprintId,
  });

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
  const selectedSprintFromList = sprints.find((s) => s.id === querySprintId);
  const selectedSprintName = selectedSprintDisplayName(selectedSprintFromList, sprintInfo);

  useMainPageClientRedirects({
    boardId: queryBoardId,
    isMounted,
    needsBoardPick,
    pathname,
    router,
    searchParamsKey,
    setStoredBoardId: setSelectedBoardId,
    setStoredSprintId: setSelectedSprintIdState,
    sprintId: querySprintId,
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

  // Смена спринта — это смена адреса; выбор и память обновятся следом за ним.
  const handleSprintChange = useCallback(
    (sprintId: number | null) => {
      if (queryBoardId != null && sprintId != null) {
        router.replace(canonicalPlannerUrl(queryBoardId, sprintId, searchParamsKey), { scroll: false });
      }
    },
    [queryBoardId, router, searchParamsKey]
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
    showFullScreenLoading,
    sprintInfo,
    sprints,
    sprintsLoading,
    tasks,
    tasksPending,
    handleSprintChange,
  };
}
