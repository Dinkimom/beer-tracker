import type { Page } from '@playwright/test';

import { en, expect, openDemoPlanner, test } from '../fixtures';

/** TC-185: подсказка полоски фазы на таймлайне факта закрепляется кликом и открепляется кликом, кликом мимо и Esc. */

const toolbar = en.sprintPlanner.swimlane.placementToolbar;

async function showFactTimeline(page: Page): Promise<void> {
  await page.getByRole('button', { name: toolbar.layers }).first().click();
  await page.getByText(toolbar.layerFactTimeline, { exact: true }).first().click();
  await page.keyboard.press('Escape');
}

/** Курсор в левый край экрана — мимо полосок и подсказки, но без клика. */
async function moveAway(page: Page): Promise<void> {
  await page.mouse.move(2, 400);
}

test('TC-185: клик по полоске факта закрепляет подсказку без мигания, клик, клик мимо и Esc закрывают', async ({
  page,
}) => {
  await openDemoPlanner(page);
  await showFactTimeline(page);

  const bar = page.getByTestId('swimlane-fact-phase').first();
  const tip = page.locator('[data-radix-popper-content-wrapper]');

  await bar.hover();
  await expect(tip).toHaveCount(1);

  // Клик по открытой наведением подсказке её не закрывает: ни одного data-state="closed" за клик.
  await page.evaluate(() => {
    const w = window as unknown as { __tipClosed: number };
    w.__tipClosed = 0;
    new MutationObserver((records) => {
      for (const r of records) {
        if ((r.target as Element).getAttribute('data-state') === 'closed') w.__tipClosed++;
      }
    }).observe(document.body, { attributeFilter: ['data-state'], attributes: true, subtree: true });
  });
  await bar.click();
  await moveAway(page);
  await expect(tip).toHaveCount(1);
  expect(await page.evaluate(() => (window as unknown as { __tipClosed: number }).__tipClosed)).toBe(0);

  await bar.click();
  await moveAway(page);
  await expect(tip).toHaveCount(0);

  await bar.click();
  await moveAway(page);
  await expect(tip).toHaveCount(1);
  await page.mouse.click(2, 400);
  await expect(tip).toHaveCount(0);

  await bar.click();
  await moveAway(page);
  await expect(tip).toHaveCount(1);
  await page.keyboard.press('Escape');
  await expect(tip).toHaveCount(0);
});
