import type { SprintTab } from '@/components/PageHeader';
import type { SprintListItem } from '@/types/tracker';

import { buildPlannerPath, parsePlannerPath } from '@/lib/planner/plannerUrl';
import { resolveValidatedSprintId } from '@/lib/planner/resolveValidatedSprintId';
import { formatSprintListItemDisplayName } from '@/utils/sprintDisplayName';

import {
  isMainPageLoadingGatePending,
  resolveShowFullScreenLoadingFromGates,
} from './mainPageClientLoadingHelpers';

export { isSprintBoardTab } from './mainPageClientLoadingHelpers';

export function appendQuery(path: string, searchParamsKey: string): string {
  if (!searchParamsKey) {
    return path;
  }
  return `${path}?${searchParamsKey}`;
}

export function canonicalPlannerUrl(
  boardId: number,
  sprintId: number,
  searchParamsKey: string
): string {
  return appendQuery(buildPlannerPath(boardId, sprintId), searchParamsKey);
}

export function selectedSprintDisplayName(
  selectedSprint: SprintListItem | undefined,
  sprintInfo: { name?: string | null } | null
): string | null {
  if (selectedSprint) {
    return formatSprintListItemDisplayName(selectedSprint);
  }
  return sprintInfo?.name ?? null;
}

export function resolveSprintDataErrorMessage({
  sprintsError,
  tasksError,
  t,
}: {
  sprintsError: unknown;
  tasksError: unknown;
  t: (key: string) => string;
}): string | null {
  if (!sprintsError && !tasksError) {
    return null;
  }
  if (sprintsError instanceof Error) {
    return sprintsError.message;
  }
  if (tasksError instanceof Error) {
    return tasksError.message;
  }
  return t('sprint.errors.genericLoad');
}

function isKnownPlannerBoard(
  getBoardById: (id: number) => unknown,
  boardId: number | null | undefined
): boolean {
  return boardId != null && Boolean(getBoardById(boardId));
}

/**
 * Доска планера. Источник — адрес (`/planner/:доска/sprint/:спринт`). На корне `/` адрес её не называет:
 * берём последнюю открытую (хранилище браузера), иначе доску своей команды. Доска годится, только если
 * она есть среди команд организации (GET /api/boards) — иначе не дёргаем трекер со старым id (другой
 * провайдер, другая организация) и отправляем выбирать команду.
 */
export function resolvePlannerBoard(params: {
  boardsLoading: boolean;
  getBoardById: (id: number) => unknown;
  /** Доска первой своей команды: открывается, когда последней открытой доски нет. */
  myTeamBoardId: number | null;
  pathname: string;
  storedBoardId: number | null;
}): { boardId: number | null; needsBoardPick: boolean } {
  if (params.boardsLoading) {
    return { boardId: null, needsBoardPick: false };
  }
  const fromUrl = parsePlannerPath(params.pathname);
  const candidates = fromUrl ? [fromUrl.boardId] : [params.storedBoardId, params.myTeamBoardId];
  const boardId = candidates.find((id) => isKnownPlannerBoard(params.getBoardById, id)) ?? null;
  return { boardId, needsBoardPick: boardId == null };
}

/**
 * Спринт планера. Источник — адрес; на корне `/` и на пути доски без спринта (`/planner/:доска`) —
 * последний открытый спринт этой доски. Когда список
 * спринтов доски загружен, спринт сверяется с ним: которого нет в списке, заменяется на активный или первый.
 * Пока список пуст (не загружен или у доски нет спринтов), значение остаётся как есть.
 */
export function resolvePlannerSprint(params: {
  boardId: number | null;
  pathname: string;
  sprints: Array<{ archived?: boolean; id: number; status?: string }>;
  storedBoardId: number | null;
  storedSprintId: number | null;
}): number | null {
  if (params.boardId == null) {
    return null;
  }
  const remembered = params.storedBoardId === params.boardId ? params.storedSprintId : null;
  return resolveValidatedSprintId(parsePlannerPath(params.pathname)?.sprintId ?? remembered, params.sprints);
}

/**
 * Куда переписать адрес, чтобы он называл выбранные доску и спринт: с корня — на канонический путь,
 * с пути со спринтом, которого у доски нет, — на исправленный; доска без спринтов — на `/planner/:доска`.
 * `null` — адрес уже верный или доска ещё не выбрана.
 */
export function plannerCanonicalRedirect(params: {
  boardId: number | null;
  pathname: string;
  searchParamsKey: string;
  sprintId: number | null;
}): string | null {
  if (params.boardId == null) {
    return null;
  }
  const next = appendQuery(buildPlannerPath(params.boardId, params.sprintId), params.searchParamsKey);
  return next === appendQuery(params.pathname, params.searchParamsKey) ? null : next;
}

export function resolveShowFullScreenLoading(params: {
  activeTab: SprintTab;
  boardsLoading: boolean;
  boardSwitchPending: boolean;
  isMounted: boolean;
  positionsPending: boolean;
  selectedBoardId: number | null;
  selectedSprintId: number | null;
  sprintsLoading: boolean;
  tasksPending: boolean;
}): boolean {
  return resolveShowFullScreenLoadingFromGates({
    activeTab: params.activeTab,
    boardsLoading: params.boardsLoading,
    boardSwitchPending: params.boardSwitchPending,
    isMounted: params.isMounted,
    selectedBoardId: params.selectedBoardId,
    sprintBoardGatesPending: isMainPageLoadingGatePending(params),
  });
}
