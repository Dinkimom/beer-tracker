import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';

import { parsePlannerPath } from '@/lib/planner/plannerUrl';
import { resolveValidatedSprintId } from '@/lib/planner/resolveValidatedSprintId';

import {
  getCanonicalPlannerRedirectTarget,
  getPlannerPathStorageSync,
  getPlannerPathSyncRedirectTarget,
  isPlannerDeepLinkStorageSyncPending,
  resolveSprintListValidationAction,
  shouldRedirectToSelectBoard,
} from './mainPageClientHelpers';

/** Страница открыта по ссылке `/planner/:boardId/sprint/:sprintId`; `key` — `boardId-sprintId`. */
interface PlannerDeepLink {
  boardId: number;
  key: string;
  sprintId: number;
}

/** То, что страница знает до загрузки данных спринта: доски, адрес и прямая ссылка. */
export interface MainPageShell {
  boardsLoading: boolean;
  /** Прямая ссылка: доску проверяем в списке пользователя и синхронизируем хранилище; null — открыт корень. */
  deepLink: PlannerDeepLink | null;
  isMounted: boolean;
  /** Доска первой своей команды: открывается, когда сохранённой доски нет. */
  myTeamBoardId: number | null;
  pathname: string;
  router: { push: (url: string) => void; replace: (url: string, opts?: { scroll: boolean }) => void };
  searchParamsKey: string;
  getBoardById: (id: number) => unknown;
}

export function useMainPageClientRedirects({
  boardsLoading,
  deepLink,
  getBoardById,
  isMounted,
  myTeamBoardId,
  pathname,
  router,
  searchParamsKey,
  selectedBoardId,
  selectedSprintId,
  setSelectedBoardId,
  setSelectedSprintIdState,
  sprints,
}: MainPageShell & {
  selectedBoardId: number | null;
  selectedSprintId: number | null;
  setSelectedBoardId: (id: number | null) => void;
  setSelectedSprintIdState: (value: number | ((current: number | null) => number | null) | null) => void;
  sprints: Array<{ id: number; status?: string; archived?: boolean }>;
}) {
  // Эффекты зависят от значений ссылки, а не от объекта: он пересоздаётся на каждом рендере страницы.
  const isPlannerDeepLink = deepLink != null;
  const plannerBoardId = deepLink?.boardId;
  const plannerDeepLinkKey = deepLink?.key ?? null;

  /** Сохранённый спринт сверяется со списком доски; спринт из адреса имеет приоритет. */
  const updateSprintIdWithValidation = useCallback(
    (list: Array<{ id: number; status?: string; archived?: boolean }>) => {
      const urlSprintId = parsePlannerPath(pathname)?.sprintId ?? null;
      setSelectedSprintIdState((currentSprintId) => {
        const next = resolveValidatedSprintId(currentSprintId, list, urlSprintId);
        if (currentSprintId != null && next !== currentSprintId && !list.some((s) => s.id === currentSprintId)) {
          console.warn(`Stored sprint ${currentSprintId} is not in the board sprint list, picking another one`);
        }
        return next;
      });
    },
    [pathname, setSelectedSprintIdState]
  );

  const lastSyncedPlannerKeyRef = useRef<string | null>(null);
  const isPlannerDeepLinkSyncPending = useCallback(
    () =>
      isPlannerDeepLinkStorageSyncPending({
        lastSyncedPlannerKey: lastSyncedPlannerKeyRef.current,
        pathname,
        plannerDeepLinkKey,
      }),
    [pathname, plannerDeepLinkKey]
  );

  /**
   * URL (pathname) → storage сразу. Не берём board/sprint из props страницы: при
   * `router.push` из уведомлений `usePathname` обновляется раньше `use(params)`,
   * и запись «старых» props откатывает переход. Path-sync (storage → URL)
   * блокируется, пока ключ pathname не записан и пока props не догнали URL.
   */
  useLayoutEffect(() => {
    if (!isMounted) return;
    const next = getPlannerPathStorageSync({
      lastSyncedPlannerKey: lastSyncedPlannerKeyRef.current,
      pathname,
    });
    if (!next) return;
    lastSyncedPlannerKeyRef.current = next.key;
    setSelectedBoardId(next.boardId);
    setSelectedSprintIdState(next.sprintId);
  }, [isMounted, pathname, setSelectedBoardId, setSelectedSprintIdState]);

  useLayoutEffect(() => {
    if (!isMounted || !isPlannerDeepLink || boardsLoading) return;
    if (plannerBoardId == null || getBoardById(plannerBoardId)) return;
    router.replace('/select-board');
  }, [isMounted, isPlannerDeepLink, boardsLoading, plannerBoardId, getBoardById, router]);

  useEffect(() => {
    const next = getCanonicalPlannerRedirectTarget({
      boardsLoading,
      getBoardById,
      isMounted,
      isPlannerDeepLinkSyncPending,
      pathname,
      searchParamsKey,
      selectedBoardId,
      selectedSprintId,
    });
    if (!next) return;
    router.replace(next, { scroll: false });
  }, [
    isMounted,
    boardsLoading,
    isPlannerDeepLinkSyncPending,
    pathname,
    selectedBoardId,
    selectedSprintId,
    getBoardById,
    router,
    searchParamsKey,
  ]);

  useEffect(() => {
    const next = getPlannerPathSyncRedirectTarget({
      boardsLoading,
      isMounted,
      isPlannerDeepLinkSyncPending,
      pathname,
      searchParamsKey,
      selectedBoardId,
      selectedSprintId,
      sprints,
    });
    if (!next) return;
    router.replace(next, { scroll: false });
  }, [
    isMounted,
    boardsLoading,
    isPlannerDeepLinkSyncPending,
    pathname,
    selectedBoardId,
    selectedSprintId,
    router,
    searchParamsKey,
    sprints,
  ]);

  useEffect(() => {
    if (
      !shouldRedirectToSelectBoard({
        boardsLoading,
        getBoardById,
        isMounted,
        isPlannerDeepLink,
        plannerBoardId,
        selectedBoardId,
      })
    ) {
      return;
    }
    setSelectedSprintIdState(null);
    if (myTeamBoardId != null) {
      setSelectedBoardId(myTeamBoardId);
      return;
    }
    setSelectedBoardId(null);
    router.push('/select-board');
  }, [
    boardsLoading,
    getBoardById,
    isMounted,
    isPlannerDeepLink,
    myTeamBoardId,
    plannerBoardId,
    router,
    selectedBoardId,
    setSelectedBoardId,
    setSelectedSprintIdState,
  ]);

  useEffect(() => {
    const action = resolveSprintListValidationAction({
      isPlannerDeepLinkSyncPending,
      selectedBoardId,
      sprintsLength: sprints.length,
    });
    if (action === 'clear-sprint') {
      setSelectedSprintIdState(null);
      return;
    }
    if (action === 'validate') {
      updateSprintIdWithValidation(sprints);
    }
  }, [isPlannerDeepLinkSyncPending, sprints, selectedBoardId, setSelectedSprintIdState, updateSprintIdWithValidation]);
}
