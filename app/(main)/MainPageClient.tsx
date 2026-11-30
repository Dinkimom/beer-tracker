'use client';

import type { SprintTab } from '@/components/PageHeader';
import type { SprintListItem } from '@/types/tracker';

import { useQueryClient } from '@tanstack/react-query';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useCallback, useEffect, useMemo, useState } from 'react';

import { ErrorBoundary } from '@/components/ErrorBoundary';
import { LoadingOverlay } from '@/components/LoadingOverlay';
import { PageHeader, SPRINT_TABS } from '@/components/PageHeader';
import { PhaseCardColorSchemeProvider } from '@/components/PhaseCardColorSchemeContext';
import { Snow } from '@/components/Snow';
import { useI18n } from '@/contexts/LanguageContext';
import { PlannerOnboardingReplayBridge } from '@/contexts/PlannerOnboardingReplayBridge';
import { PlannerRemoteMediaProvider } from '@/contexts/PlannerRemoteMediaContext';
import { useBoards } from '@/features/board/hooks/useBoards';
import { PlannerTabContent } from '@/features/planner/PlannerTabContent';
import { SPRINTS_STALE_TIME_MS, sprintsQueryKey } from '@/features/sprint/hooks/useSprints';
import { fetchSprints } from '@/lib/beerTrackerApi';
import { buildPlannerPath } from '@/lib/planner/plannerUrl';
import { pickDefaultSprint } from '@/lib/planner/resolveValidatedSprintId';

import { MainPageClientAccessDeniedView } from './MainPageClientAccessDeniedView';
import { MainPageClientErrorView } from './MainPageClientErrorView';
import { appendQuery } from './mainPageClientHelpers';
import { MainPageClientRedirectingView } from './MainPageClientRedirectingView';
import { useMainPageClientData } from './useMainPageClientData';
import { usePlannerDocumentTitle } from './usePlannerDocumentTitle';

function computeMainPagePlannerAccessDenied(params: {
  activeOrganizationCanUsePlanner: boolean | undefined;
  activeOrganizationPresent: boolean;
  isMounted: boolean;
  sessionLoading: boolean;
  signedIn: boolean;
}): boolean {
  return (
    params.isMounted &&
    params.signedIn &&
    !params.sessionLoading &&
    params.activeOrganizationPresent &&
    params.activeOrganizationCanUsePlanner === false
  );
}

const sprintTabParser = parseAsStringLiteral(SPRINT_TABS).withDefault('board');

/**
 * После первого подъёма MainPageClient в этой вкладке не показываем полноэкранный лоадер при remount
 * (например router.replace между /planner/:board/sprint/:sprint — иначе isMounted снова false на кадр).
 */
let mainPageClientShellEverReady = false;

export default function MainPageClient() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const { getBoardById, getBoardSelectorLabel, isLoading: boardsLoading, myTeamBoardId } = useBoards();

  const [{ tab: activeTab }, setQueryStates] = useQueryStates(
    {
      tab: sprintTabParser,
    },
    { shallow: false }
  );

  const searchParamsKey = searchParams.toString();

  const [isMounted, setIsMounted] = useState(
    () => typeof window !== 'undefined' && mainPageClientShellEverReady
  );
  const [isBoardSwitchPending, setIsBoardSwitchPending] = useState(false);

  useEffect(() => {
    queueMicrotask(() => {
      mainPageClientShellEverReady = true;
      setIsMounted(true);
    });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(searchParamsKey);
    if (!params.has('page') && !params.has('epicId') && !params.has('featureId')) {
      return;
    }
    params.delete('page');
    params.delete('epicId');
    params.delete('featureId');
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }, [pathname, router, searchParamsKey]);

  const {
    error,
    goalTaskIds,
    handleSprintChange,
    loading,
    productTenant,
    reloadTasksMutation,
    selectedBoardId,
    selectedSprintId,
    selectedSprintName,
    showFullScreenLoading,
    sprintInfo,
    sprints,
    sprintsLoading,
    tasks,
    tasksPending,
  } = useMainPageClientData({
    activeTab,
    boardsLoading,
    boardSwitchPending: isBoardSwitchPending,
    getBoardById,
    isMounted,
    myTeamBoardId,
    pathname,
    router,
    searchParamsKey,
    t,
  });

  const boardName = useMemo(
    () => getBoardSelectorLabel(selectedBoardId),
    [selectedBoardId, getBoardSelectorLabel]
  );

  usePlannerDocumentTitle({
    backlogTitle: t('header.sprintTabs.backlog'),
    boardLabel: boardName,
    sprintName: selectedSprintName,
    tab: activeTab,
  });

  const adminHref = useMemo(() => {
    const hasAdminAccess =
      productTenant.activeOrganization?.canAccessAdmin === true ||
      productTenant.organizations.some((o) => o.canAccessAdmin);
    return hasAdminAccess ? '/admin/org' : null;
  }, [productTenant.activeOrganization, productTenant.organizations]);

  const handleTabChange = useCallback(
    (tab: SprintTab) => {
      setQueryStates({ tab });
    },
    [setQueryStates]
  );

  const handleTasksReload = (options?: { showToast?: boolean }) => {
    reloadTasksMutation.mutate(options);
  };

  // Смена доски — это смена адреса: выбор и память о последнем открытом обновятся следом за ним.
  const handleBoardChange = useCallback(
    async (boardId: number | null) => {
      if (!boardId) {
        router.push('/select-board');
        return;
      }
      if (boardId === selectedBoardId) {
        return;
      }

      setIsBoardSwitchPending(true);
      try {
        const sprintsData: SprintListItem[] = await queryClient.fetchQuery({
          queryFn: () => fetchSprints(boardId),
          queryKey: sprintsQueryKey(boardId),
          staleTime: SPRINTS_STALE_TIME_MS,
        });
        const path = buildPlannerPath(boardId, pickDefaultSprint(sprintsData)?.id);
        router.replace(appendQuery(path, searchParamsKey), { scroll: false });
      } catch (err) {
        console.error('Error loading sprints:', err);
      } finally {
        setIsBoardSwitchPending(false);
      }
    },
    [selectedBoardId, router, queryClient, searchParamsKey]
  );

  const plannerAccessDenied = computeMainPagePlannerAccessDenied({
    activeOrganizationCanUsePlanner: productTenant.activeOrganization?.canUsePlanner,
    activeOrganizationPresent: productTenant.activeOrganization != null,
    isMounted,
    sessionLoading: productTenant.sessionLoading,
    signedIn: productTenant.signedIn,
  });

  if (error) {
    return <MainPageClientErrorView error={error} t={t} />;
  }

  if (plannerAccessDenied) {
    return <MainPageClientAccessDeniedView t={t} />;
  }

  if (!selectedBoardId) {
    if (!isMounted || boardsLoading) {
      return <LoadingOverlay isVisible message={t('common.loading')} />;
    }
    return <MainPageClientRedirectingView t={t} />;
  }

  return (
    <ErrorBoundary>
      <Snow />
      <PhaseCardColorSchemeProvider>
        <PlannerRemoteMediaProvider enabled={!showFullScreenLoading}>
          <PlannerOnboardingReplayBridge>
            <div className="flex h-screen flex-col overflow-hidden bg-ds-canvas">
              <PageHeader
                activeTab={activeTab}
                adminHref={adminHref}
                boardName={boardName}
                selectedBoardId={selectedBoardId}
                onBoardChange={handleBoardChange}
                onTabChange={handleTabChange}
              />

              <div className="flex min-h-0 flex-1 flex-col px-3 pb-3 pt-0">
                <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                  {/* После гидрации планер живёт под оверлеем: чанк свимлейна грузится параллельно с API. */}
                  {isMounted ? (
                    <PlannerTabContent
                      activeTab={activeTab}
                      goalTaskIds={goalTaskIds}
                      loading={loading}
                      reloadTasksPending={reloadTasksMutation.isPending}
                      selectedBoardId={selectedBoardId}
                      sprintInfo={sprintInfo}
                      sprintSelection={{ selectedSprintId, sprints, sprintsLoading, onSprintChange: handleSprintChange }}
                      tasks={tasks}
                      tasksPending={tasksPending}
                      onTasksReload={handleTasksReload}
                    />
                  ) : null}
                </div>
              </div>
            </div>
            <LoadingOverlay isVisible={showFullScreenLoading} message={t('common.loading')} />
          </PlannerOnboardingReplayBridge>
        </PlannerRemoteMediaProvider>
      </PhaseCardColorSchemeProvider>
    </ErrorBoundary>
  );
}
