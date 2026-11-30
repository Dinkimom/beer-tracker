import type { Page } from '@playwright/test';

import { DEMO_DEV_DISPLAY } from '@/lib/demo/demoFixtureSeedTasks';

import { en, expect, openDemoPlanner, test } from '../fixtures';

const controls = en.sprintPlanner.controls;

/** Шапка строки человека: ячейка с его именем в колонке команды. */
const rowHeader = (page: Page, name: string) =>
  page.locator('[data-swimlane-summary]').filter({ hasText: name });

/**
 * TC-180: в режиме «По исполнителям» шапка строки показывает, сколько занято из велосити человека, —
 * той же шкалой и разницей, что полоса нагрузки режима «По фичам». В демо у Боба 11 sp при велосити 7.
 */
test('TC-180: занято из велосити в шапке строки человека', async ({ page }) => {
  await openDemoPlanner(page);

  await test.step('перегруз — красная шкала и разница', async () => {
    const bob = rowHeader(page, DEMO_DEV_DISPLAY.bob.name);
    await expect(bob.locator('[data-person-load-bar]')).toHaveAttribute('data-person-load-bar', 'over');
    await expect(bob.locator('[data-person-load-over]')).toHaveText('+4 sp');
  });

  await test.step('в пределах велосити — шкала без разницы', async () => {
    const carol = rowHeader(page, DEMO_DEV_DISPLAY.carol.name);
    await expect(carol.locator('[data-person-load-bar]')).toHaveAttribute('data-person-load-bar', 'ok');
    await expect(carol.locator('[data-person-load-over]')).toHaveCount(0);
  });

  await test.step('в шапках строк фич шкалы нет', async () => {
    await page.getByRole('button', { exact: true, expanded: false, name: controls.viewByAssignees }).click();
    await page.getByRole('dialog').getByRole('option', { exact: true, name: controls.viewByFeatures }).click();
    await expect(page.locator('[data-feature-lane-people-load]')).toBeVisible();
    await expect(page.locator('[data-swimlane-summary] [data-person-load-bar]')).toHaveCount(0);
  });
});
