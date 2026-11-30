import type { Page } from '@playwright/test';

import fs from 'node:fs';

import { expect, test } from '@playwright/test';

import { sidebarTasksTab } from '../swimlane';

import { type StandSeed } from './seedOtorva';
import { STAND_SEED_FILE, ui } from './stand';

/**
 * Адрес планера на стенде: доска и спринт в пути (`/planner/:доска/sprint/:спринт`). Сценарии закрывают
 * редиректы главной страницы, которых не видно на демо: корень, чужая доска, смена спринта.
 */
const seed = (): StandSeed => JSON.parse(fs.readFileSync(STAND_SEED_FILE, 'utf8')) as StandSeed;

const plannerPath = (boardId: number, sprintId: number) => new RegExp(`/planner/${boardId}/sprint/${sprintId}(\\?|$)`);

async function expectBoardLoaded(page: Page): Promise<void> {
  await expect(sidebarTasksTab(page, ui.sidebar.tabs.tasks)).toBeVisible({ timeout: 60_000 });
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
  await expectBoardLoaded(page);

  await page.reload();
  await expect(page).toHaveURL(plannerPath(boardId, sprints.next));
  await expectBoardLoaded(page);
});

test('TC-162: ссылка на другой спринт открывает его, а не последний открытый', async ({ page }) => {
  const { boardId, sprints } = seed();
  await page.goto(`/planner/${boardId}/sprint/${sprints.current}`);
  await expectBoardLoaded(page);

  // В памяти браузера — текущий спринт; адрес называет прошлый, и он главнее.
  // Прошлый спринт пуст (вкладка «Задачи» без счётчика) — признак загрузки здесь селектор спринта.
  await page.goto(`/planner/${boardId}/sprint/${sprints.previous}`);
  await expect(page.getByRole('button', { name: new RegExp(`^${sprints.previous} `) }).first()).toBeVisible({
    timeout: 60_000,
  });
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
