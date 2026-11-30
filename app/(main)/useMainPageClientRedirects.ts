import { useEffect, useLayoutEffect } from 'react';

import { isPlannerPath } from '@/lib/planner/plannerUrl';

import { plannerCanonicalRedirect } from './mainPageClientHelpers';

/** То, что страница знает до загрузки данных спринта: доски, адрес и роутер. */
export interface MainPageShell {
  boardsLoading: boolean;
  isMounted: boolean;
  /** Доска первой своей команды: открывается, когда последней открытой доски нет. */
  myTeamBoardId: number | null;
  pathname: string;
  router: { push: (url: string) => void; replace: (url: string, opts?: { scroll: boolean }) => void };
  searchParamsKey: string;
  getBoardById: (id: number) => unknown;
}

/**
 * Адрес планера и память о последнем открытом. Доска и спринт уже выбраны по адресу
 * (`resolvePlannerBoard`, `resolvePlannerSprint`); здесь — три следствия этого выбора:
 * запомнить его, увести на выбор команды, если доски нет, и привести адрес к каноническому.
 * Обратного пути «хранилище → адрес» нет, поэтому переход по ссылке ничто не откатывает.
 */
export function useMainPageClientRedirects({
  boardId,
  isMounted,
  needsBoardPick,
  pathname,
  router,
  searchParamsKey,
  setStoredBoardId,
  setStoredSprintId,
  sprintId,
}: Pick<MainPageShell, 'isMounted' | 'pathname' | 'router' | 'searchParamsKey'> & {
  boardId: number | null;
  /** Ни адрес, ни память, ни своя команда не дали доску из списка организации. */
  needsBoardPick: boolean;
  setStoredBoardId: (id: number | null) => void;
  setStoredSprintId: (id: number | null) => void;
  sprintId: number | null;
}) {
  // Память о последнем открытом: с неё начинает корень `/` и её читают экраны вне этой страницы.
  useLayoutEffect(() => {
    if (!isMounted || boardId == null) return;
    setStoredBoardId(boardId);
    setStoredSprintId(sprintId);
  }, [boardId, isMounted, setStoredBoardId, setStoredSprintId, sprintId]);

  useEffect(() => {
    if (!isMounted || !needsBoardPick) return;
    if (isPlannerPath(pathname)) {
      // Ссылка на доску, которой нет у пользователя: память не трогаем — она про его собственную доску.
      router.replace('/select-board');
      return;
    }
    setStoredBoardId(null);
    setStoredSprintId(null);
    router.push('/select-board');
  }, [isMounted, needsBoardPick, pathname, router, setStoredBoardId, setStoredSprintId]);

  useEffect(() => {
    if (!isMounted) return;
    const next = plannerCanonicalRedirect({ boardId, pathname, searchParamsKey, sprintId });
    if (next) {
      router.replace(next, { scroll: false });
    }
  }, [boardId, isMounted, pathname, router, searchParamsKey, sprintId]);
}
