import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { sidebarTasksTab } from '../swimlane';

import { readStandSeed as seed, restoreStand, STAND_LEAD, STAND_LEAD_TEAM, STAND_TEAM, ui } from './stand';

/**
 * Адрес планера на стенде: доска и спринт в пути (`/planner/:доска/sprint/:спринт`). Сценарии закрывают
 * редиректы главной страницы, которых не видно на демо: корень, чужая доска, смена спринта.
 */
test.beforeAll(() => restoreStand());

const plannerPath = (boardId: number, sprintId: number) => new RegExp(`/planner/${boardId}/sprint/${sprintId}(\\?|$)`);

async function expectBoardLoaded(page: Page): Promise<void> {
  await expect(sidebarTasksTab(page, ui.sidebar.tabs.tasks)).toBeVisible({ timeout: 60_000 });
}

/** Спринт без задач: вкладка «Задачи» без счётчика, признак загрузки — селектор спринта (номер из названия; у доски «Демо» совпадает с id). */
async function expectEmptySprintOpen(page: Page, sprintId: number): Promise<void> {
  await expect(page.getByRole('button', { name: new RegExp(`^${sprintId} `) }).first()).toBeVisible({ timeout: 60_000 });
}

test('TC-159: корень открывает последнюю доску и спринт по каноническому адресу', async ({ page }) => {
  const { boardId, sprints } = seed();
  await page.goto(`/planner/${boardId}/sprint/${sprints.current}`);
  await expectBoardLoaded(page);

  await page.goto('/');
  await page.waitForURL(plannerPath(boardId, sprints.current));
  await expectBoardLoaded(page);
});

test('TC-160: ссылка на доску, которой нет у пользователя, ведёт на выбор команды', async ({ page }) => {
  await page.goto('/planner/987654/sprint/1');
  await page.waitForURL(/\/select-board/);
});

test('TC-161: смена спринта в селекторе меняет адрес и переживает перезагрузку', async ({ page }) => {
  const { boardId, sprints } = seed();
  await page.goto(`/planner/${boardId}/sprint/${sprints.current}`);
  await expectBoardLoaded(page);

  // Спринты в селекторе — номер и даты; номер спринта на доске стенда — его id в otorva.
  await page.getByRole('button', { name: new RegExp(`^${sprints.current} `) }).first().click();
  await page.getByRole('button', { name: new RegExp(`^${sprints.next} `) }).click();
  await page.waitForURL(plannerPath(boardId, sprints.next));
  await expectEmptySprintOpen(page, sprints.next);

  await page.reload();
  await expect(page).toHaveURL(plannerPath(boardId, sprints.next));
  await expectEmptySprintOpen(page, sprints.next);
});

test('TC-162: ссылка на другой спринт открывает его, а не последний открытый', async ({ page }) => {
  const { boardId, sprints } = seed();
  await page.goto(`/planner/${boardId}/sprint/${sprints.current}`);
  await expectBoardLoaded(page);

  // В памяти браузера — текущий спринт; адрес называет прошлый, и он главнее.
  await page.goto(`/planner/${boardId}/sprint/${sprints.previous}`);
  await expectEmptySprintOpen(page, sprints.previous);
  await expect(page).toHaveURL(plannerPath(boardId, sprints.previous));

  await test.step('корень теперь ведёт на него', async () => {
    await page.goto('/');
    await page.waitForURL(plannerPath(boardId, sprints.previous));
  });
});

test('TC-163: адрес доски без спринта приводит к её спринту; спринта, которого нет, — к активному', async ({ page }) => {
  const { boardId, sprints } = seed();
  await page.goto(`/planner/${boardId}/sprint/${sprints.current}`);
  await expectBoardLoaded(page);

  await page.goto(`/planner/${boardId}`);
  await page.waitForURL(plannerPath(boardId, sprints.current));
  await expectBoardLoaded(page);

  await page.goto(`/planner/${boardId}/sprint/987654`);
  await page.waitForURL(plannerPath(boardId, sprints.current));
  await expectBoardLoaded(page);
});

test('TC-165: смена команды в шапке открывает её доску и спринт по адресу', async ({ page }) => {
  const { boardId, platform, sprints } = seed();
  await page.goto(`/planner/${boardId}/sprint/${sprints.current}`);
  await expectBoardLoaded(page);

  await page.getByRole('button', { exact: true, name: STAND_TEAM }).first().click();
  await page.getByRole('button', { exact: true, name: STAND_LEAD_TEAM }).click();
  await page.waitForURL(plannerPath(platform.boardId, platform.sprintId));
  // На доске второй команды — строка её единственного участника.
  await expect(page.getByText(`${STAND_LEAD.firstName} ${STAND_LEAD.lastName}`)).toBeVisible({ timeout: 60_000 });

  await test.step('перезагрузка и корень остаются на новой доске', async () => {
    await page.reload();
    await expect(page).toHaveURL(plannerPath(platform.boardId, platform.sprintId));
    await page.goto('/');
    await page.waitForURL(plannerPath(platform.boardId, platform.sprintId));
  });
});
