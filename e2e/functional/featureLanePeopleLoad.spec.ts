import type { Locator, Page } from '@playwright/test';

import { DEMO_DEV_DISPLAY } from '@/lib/demo/demoFixtureSeedTasks';

import { en, expect, openDemoPlanner, test } from '../fixtures';

const controls = en.sprintPlanner.controls;

async function switchBoardMode(page: Page, from: string, to: string): Promise<void> {
  await page.getByRole('button', { exact: true, expanded: false, name: from }).click();
  await page.getByRole('dialog').getByRole('option', { exact: true, name: to }).click();
}

/** Прозрачность карточки — на её слое `.task-bar-opacity-layer`; значение берём после перехода. */
const opacityOf = (card: Locator) =>
  card.locator('.task-bar-opacity-layer').first().evaluate((el) => Number(getComputedStyle(el).opacity));

/**
 * TC-177: в режиме «По фичам» строки — фичи, и нагрузку человека показывает полоса под панелью контролов.
 * В демо у Боба 11 sp при велосити 7: перегруз на 4. Клик по человеку гасит чужие карточки.
 */
test('TC-177: по фичам — полоса нагрузки людей и подсветка карточек человека', async ({ page }) => {
  await openDemoPlanner(page);
  const strip = page.locator('[data-feature-lane-people-load]');
  await expect(strip).toHaveCount(0);

  await switchBoardMode(page, controls.viewByAssignees, controls.viewByFeatures);
  await expect(strip).toBeVisible();
  await expect(strip.locator('[data-load-person]')).toHaveCount(5);

  const bob = strip.locator('[data-load-person]').filter({ hasText: DEMO_DEV_DISPLAY.bob.name });
  await test.step('занято из велосити и перегруз', async () => {
    await expect(bob).toContainText('11 of 7 sp');
    await expect(bob).toContainText('+4 sp');
    await expect(bob).toHaveAttribute('data-load-over', '');
    // Тестировщик считается в TP и в велосити укладывается.
    const carol = strip.locator('[data-load-person]').filter({ hasText: DEMO_DEV_DISPLAY.carol.name });
    await expect(carol).toContainText('5 of 6.7 tp');
    await expect(carol).not.toHaveAttribute('data-load-over', '');
  });

  const bobCard = page.locator('#task-DEMO-102');
  const aliceCard = page.locator('#task-DEMO-101');
  await test.step('клик по человеку гасит чужие карточки, повторный — возвращает', async () => {
    await bob.click();
    await expect(bob).toHaveAttribute('aria-pressed', 'true');
    await expect.poll(() => opacityOf(aliceCard)).toBeLessThan(1);
    await expect.poll(() => opacityOf(aliceCard)).toBe(0.3);
    expect(await opacityOf(bobCard)).toBe(1);
    await bob.click();
    await expect(bob).toHaveAttribute('aria-pressed', 'false');
    await expect.poll(() => opacityOf(aliceCard)).toBe(1);
  });

  await test.step('в другом режиме полосы нет и карточки не погашены', async () => {
    await bob.click();
    await switchBoardMode(page, controls.viewByFeatures, controls.viewByAssignees);
    await expect(strip).toHaveCount(0);
    await expect.poll(() => opacityOf(page.locator('#task-DEMO-101'))).toBe(1);
  });
});
