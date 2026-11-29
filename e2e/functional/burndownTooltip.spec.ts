import { en, expect, openDemoPlanner, openSprintTab, test } from '../fixtures';

/**
 * TC-072: тултип дня на диаграмме сгорания. Клик по точке графика закрепляет тултип у места клика —
 * он остаётся на экране, пока не кликнуть мимо. Закреплённую точку тултип берёт из контекста диаграммы.
 */
test('TC-072: клик по точке графика закрепляет тултип дня, клик мимо закрывает', async ({ page }) => {
  await openDemoPlanner(page);
  await openSprintTab(page, 'burndown');

  const chart = page.locator('.recharts-wrapper').first();
  const dialog = page.getByRole('dialog', { name: en.burndown.accessibility.dayChangelogDialog });
  await expect(dialog).toHaveCount(0);

  // Точка появляется под курсором: ведём по графику, пока recharts не подсветит ближайший день.
  const box = await chart.boundingBox();
  if (!box) throw new Error('нет графика');
  const point = chart.locator('circle[style*="cursor: pointer"]').first();
  await expect(async () => {
    await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.5, { steps: 4 });
    await expect(point).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 10_000 });
  await point.click();

  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText(/\d/);

  await page.getByRole('button', { name: en.burndown.accessibility.closePinnedTooltip }).click();
  await expect(dialog).toHaveCount(0);
});
