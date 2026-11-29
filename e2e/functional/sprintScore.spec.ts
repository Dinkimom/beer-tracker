import { en, expect, openDemoPlanner, test } from '../fixtures';

const score = en.sidebar.sprintScoreBlock;

/**
 * TC-153. Демо-спринт идёт, поэтому скор — прогноз. Скор считается той же формулой, что на сервере,
 * из демо-истории метрик; цели — из целей спринта демо.
 */
test('TC-153: пивскор — прогноз, разбор по компонентам, реакция на отметку цели', async ({ page }) => {
  await openDemoPlanner(page);

  // Кружки в панели спринта подписаны как прогноз и открывают метрики.
  await page.getByRole('button', { name: /^Open metrics \(forecast: [\d.]+ of 5 beers\)$/ }).click();
  await expect(page.getByText(score.forecastHint)).toBeVisible();

  const rows = page.locator('[data-score-component]');
  await expect(rows).toHaveCount(6);
  for (const label of Object.values(score.component)) {
    await expect(rows.filter({ hasText: label })).toHaveCount(1);
  }
  await expect(page.locator('[data-score-component] [role="progressbar"]').first()).toBeVisible();

  const goals = page.locator('[data-score-component="goals"]');
  await expect(goals).toContainText('Goals done: 1 of 4');
  const total = page.locator('[data-score-total]');
  const before = Number(await total.getAttribute('data-score-total'));
  expect(before).toBeGreaterThan(0);

  await page.getByRole('button', { name: new RegExp(`^${en.sidebar.tabs.goals} \\d+/\\d+$`) }).click();
  await page.getByRole('checkbox', { name: 'Checkout MVP behind flag' }).check();
  await page.getByRole('button', { exact: true, name: en.sidebar.tabs.metrics }).and(page.locator(':not(nav *)')).click();

  await expect(goals).toContainText('Goals done: 2 of 4');
  await expect.poll(async () => Number(await total.getAttribute('data-score-total'))).toBeGreaterThan(before);
});
