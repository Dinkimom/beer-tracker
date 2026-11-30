/** Query-параметр deep-link к карточке на свимлейне (`task.id` или `comment:{uuid}`). */
const PLANNER_FOCUS_TASK_QUERY_KEY = 'focusTask';

/**
 * Канонический путь планера: доска и спринт в адресе — источник выбора и прямая ссылка.
 * У доски без спринтов спринта в пути нет (`/planner/:доска`).
 * Query-параметры (page, tab, фильтры) добавляются отдельно.
 */
export function buildPlannerPath(boardId: number, sprintId?: number | null): string {
  return sprintId == null ? `/planner/${boardId}` : `/planner/${boardId}/sprint/${sprintId}`;
}

export function appendPlannerFocusTaskQuery(path: string, focusTaskId: string): string {
  const trimmed = focusTaskId.trim();
  if (!trimmed) {
    return path;
  }
  const separator = path.includes('?') ? '&' : '?';
  return `${path}${separator}${PLANNER_FOCUS_TASK_QUERY_KEY}=${encodeURIComponent(trimmed)}`;
}

export function readPlannerFocusTaskFromSearchParams(
  searchParams: Pick<URLSearchParams, 'get'>
): string | null {
  const raw = searchParams.get(PLANNER_FOCUS_TASK_QUERY_KEY)?.trim();
  return raw || null;
}

/** Ставит или снимает (`null`) deep-link к карточке в query. */
export function setPlannerFocusTaskQuery(params: URLSearchParams, focusTaskId: string | null): void {
  if (focusTaskId) {
    params.set(PLANNER_FOCUS_TASK_QUERY_KEY, focusTaskId);
  } else {
    params.delete(PLANNER_FOCUS_TASK_QUERY_KEY);
  }
}

const PLANNER_PATH_RE = /^\/planner\/(\d+)(?:\/sprint\/(\d+))?(?:\/|$)/;

/** Доска и спринт из адреса планера; `sprintId: null` — путь доски без спринта. */
export function parsePlannerPath(pathname: string): { boardId: number; sprintId: number | null } | null {
  const m = pathname.match(PLANNER_PATH_RE);
  if (!m) return null;
  return { boardId: parseInt(m[1], 10), sprintId: m[2] == null ? null : parseInt(m[2], 10) };
}

export function isPlannerPath(pathname: string): boolean {
  return PLANNER_PATH_RE.test(pathname);
}
