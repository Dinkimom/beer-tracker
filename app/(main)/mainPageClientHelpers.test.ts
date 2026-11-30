import { describe, expect, it } from 'vitest';

import { plannerCanonicalRedirect, resolvePlannerBoard, resolvePlannerSprint } from './mainPageClientHelpers';

const BOOKING_BOARD = 14684;
const MY_TEAM_BOARD = 15000;
const STALE_YANDEX_BOARD = 31;

function getBoardById(id: number) {
  return id === BOOKING_BOARD || id === MY_TEAM_BOARD ? { id } : null;
}

const boardBase = {
  boardsLoading: false,
  getBoardById,
  myTeamBoardId: null as number | null,
  pathname: '/',
  storedBoardId: null as number | null,
};

describe('resolvePlannerBoard', () => {
  it('waits until the boards list has loaded', () => {
    expect(
      resolvePlannerBoard({ ...boardBase, boardsLoading: true, pathname: `/planner/${BOOKING_BOARD}/sprint/7` })
    ).toEqual({ boardId: null, needsBoardPick: false });
  });

  it('takes the board from the planner URL, not from the last opened one', () => {
    expect(
      resolvePlannerBoard({ ...boardBase, pathname: `/planner/${BOOKING_BOARD}/sprint/7`, storedBoardId: MY_TEAM_BOARD })
    ).toEqual({ boardId: BOOKING_BOARD, needsBoardPick: false });
  });

  it('sends a link to a board outside the org team list to the picker, even with a known stored board', () => {
    expect(
      resolvePlannerBoard({
        ...boardBase,
        myTeamBoardId: MY_TEAM_BOARD,
        pathname: `/planner/${STALE_YANDEX_BOARD}/sprint/7`,
        storedBoardId: BOOKING_BOARD,
      })
    ).toEqual({ boardId: null, needsBoardPick: true });
  });

  it('opens the last opened board on the root path', () => {
    expect(resolvePlannerBoard({ ...boardBase, myTeamBoardId: MY_TEAM_BOARD, storedBoardId: BOOKING_BOARD })).toEqual({
      boardId: BOOKING_BOARD,
      needsBoardPick: false,
    });
  });

  it('ignores a leftover board id that is not in GET /api/boards and falls back to the own team board', () => {
    expect(
      resolvePlannerBoard({ ...boardBase, myTeamBoardId: MY_TEAM_BOARD, storedBoardId: STALE_YANDEX_BOARD })
    ).toEqual({ boardId: MY_TEAM_BOARD, needsBoardPick: false });
  });

  it('sends a user without a known board to the picker', () => {
    expect(resolvePlannerBoard(boardBase)).toEqual({ boardId: null, needsBoardPick: true });
    expect(resolvePlannerBoard({ ...boardBase, storedBoardId: STALE_YANDEX_BOARD })).toEqual({
      boardId: null,
      needsBoardPick: true,
    });
  });
});

const SPRINTS = [
  { id: 76985, status: 'released' },
  { id: 78804, status: 'in_progress' },
  { id: 78900, status: 'draft' },
];

const sprintBase = {
  boardId: BOOKING_BOARD as number | null,
  pathname: `/planner/${BOOKING_BOARD}/sprint/78900`,
  sprints: SPRINTS,
  storedBoardId: BOOKING_BOARD as number | null,
  storedSprintId: 76985 as number | null,
};

describe('resolvePlannerSprint', () => {
  it('follows the URL sprint, not the last opened one: a notification link is never reverted', () => {
    expect(resolvePlannerSprint(sprintBase)).toBe(78900);
  });

  it('keeps the URL sprint until the sprints list has loaded', () => {
    expect(resolvePlannerSprint({ ...sprintBase, pathname: `/planner/${BOOKING_BOARD}/sprint/1`, sprints: [] })).toBe(1);
  });

  it('replaces a URL sprint that is missing from the board list with the active one', () => {
    expect(resolvePlannerSprint({ ...sprintBase, pathname: `/planner/${BOOKING_BOARD}/sprint/1` })).toBe(78804);
  });

  it('opens the last opened sprint of the same board on the root path', () => {
    expect(resolvePlannerSprint({ ...sprintBase, pathname: '/' })).toBe(76985);
  });

  it('does not carry the last opened sprint over to another board', () => {
    expect(resolvePlannerSprint({ ...sprintBase, pathname: '/', storedBoardId: MY_TEAM_BOARD })).toBe(78804);
  });

  it('on a board-only path opens the last opened sprint of that board, else the active one', () => {
    const pathname = `/planner/${BOOKING_BOARD}`;
    expect(resolvePlannerSprint({ ...sprintBase, pathname })).toBe(76985);
    expect(resolvePlannerSprint({ ...sprintBase, pathname, storedBoardId: MY_TEAM_BOARD })).toBe(78804);
  });

  it('has no sprint without a board or when the board has no sprints', () => {
    expect(resolvePlannerSprint({ ...sprintBase, boardId: null })).toBeNull();
    expect(resolvePlannerSprint({ ...sprintBase, pathname: '/', sprints: [], storedSprintId: null })).toBeNull();
  });
});

describe('plannerCanonicalRedirect', () => {
  const base = { boardId: BOOKING_BOARD as number | null, pathname: '/', searchParamsKey: 'tab=retro', sprintId: 78804 as number | null };

  it('rewrites the root path to the canonical planner URL and keeps the query', () => {
    expect(plannerCanonicalRedirect(base)).toBe(`/planner/${BOOKING_BOARD}/sprint/78804?tab=retro`);
  });

  it('rewrites a planner URL whose sprint was replaced', () => {
    expect(plannerCanonicalRedirect({ ...base, pathname: `/planner/${BOOKING_BOARD}/sprint/1`, searchParamsKey: '' })).toBe(
      `/planner/${BOOKING_BOARD}/sprint/78804`
    );
  });

  it('keeps the URL that already names the board and sprint', () => {
    expect(plannerCanonicalRedirect({ ...base, pathname: `/planner/${BOOKING_BOARD}/sprint/78804` })).toBeNull();
  });

  it('names a board without sprints by the board-only path', () => {
    expect(plannerCanonicalRedirect({ ...base, sprintId: null })).toBe(`/planner/${BOOKING_BOARD}?tab=retro`);
    expect(plannerCanonicalRedirect({ ...base, pathname: `/planner/${BOOKING_BOARD}`, sprintId: null })).toBeNull();
  });

  it('moves a board-only path to the sprint path once a sprint is chosen', () => {
    expect(plannerCanonicalRedirect({ ...base, pathname: `/planner/${BOOKING_BOARD}`, searchParamsKey: '' })).toBe(
      `/planner/${BOOKING_BOARD}/sprint/78804`
    );
  });

  it('stays put while there is no board to name', () => {
    expect(plannerCanonicalRedirect({ ...base, boardId: null })).toBeNull();
  });
});
