import type { Page } from '@playwright/test';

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

async function selectClosedSprint(page: Page) {
  await page.getByRole('button', { name: /13\.10 - 24\.10/ }).first().click();
  await page.getByRole('dialog').last().getByText('29.09 - 10.10').click();
}

/** TC-154. Спринт 14 демо закрыт: по демо-истории метрик он получает «Ровный налив» и «Рекорд потока». */
test('TC-154: ачивки — у идущего спринта не получены, у закрытого выданы', async ({ page }) => {
  const texts = score.achievements;
  await openDemoPlanner(page);
  await page.getByRole('button', { exact: true, name: en.sidebar.tabs.metrics }).and(page.locator(':not(nav *)')).click();

  const block = page.locator('[data-sprint-achievements]');
  await expect(block).toHaveAttribute('data-sprint-achievements', '0');
  await expect(block.locator('[data-achievement]')).toHaveCount(7);
  await expect(block.getByText(texts.afterClose)).toBeVisible();
  await expect(block.locator('[data-achievement="bottomsUp"]')).toHaveAccessibleName(
    `${texts.name.bottomsUp}: ${texts.how.bottomsUp}`
  );

  await selectClosedSprint(page);
  // Итоги закрытого спринта открываются сами (TC-155) и закрывают блок, пока окно не закрыто.
  await page.getByRole('dialog', { name: score.results.title }).getByRole('button', { name: en.common.close }).click();

  await expect(block).toHaveAttribute('data-sprint-achievements', '2');
  await expect(block.getByText(texts.afterClose)).toHaveCount(0);
  const chips = block.locator('[data-achievement]');
  await expect(chips.nth(0)).toHaveAttribute('data-achievement', 'evenPour');
  await expect(chips.nth(1)).toHaveAttribute('data-achievement', 'flowRecord');
  await expect(chips.nth(1)).toHaveAccessibleName(/^Flow record: Flow efficiency \d+% — the best among past sprints/);
  await expect(block.locator('[data-earned="true"]')).toHaveCount(2);
});

/** TC-155. Спринт 14 демо закончился шесть дней назад: его итоги открываются сами, один раз. */
test('TC-155: итоги закрытого спринта открываются сами один раз и по кнопке', async ({ page }) => {
  await openDemoPlanner(page);
  const results = page.getByRole('dialog', { name: score.results.title });
  await expect(results).toHaveCount(0);

  await selectClosedSprint(page);
  await expect(results).toContainText('Sprint 14');
  await expect(results.getByText(score.results.verdict.good)).toBeVisible();
  await expect(results.locator('[data-sprint-results]')).toHaveAttribute('data-sprint-results', /^\d+$/);
  const awarded = results.locator('[data-result-achievement]');
  await expect(awarded).toHaveCount(2);
  await expect(awarded.nth(0)).toContainText(score.achievements.name.evenPour);
  await expect(awarded.nth(1)).toContainText(/Flow efficiency \d+% — the best among past sprints/);
  await results.getByRole('button', { name: en.common.close }).click();
  await expect(results).toHaveCount(0);

  // Второй раз само не открывается: ни после перезагрузки, ни на ретро.
  await page.reload();
  await selectClosedSprint(page);
  await page.getByRole('button', { exact: true, name: en.sidebar.tabs.metrics }).and(page.locator(':not(nav *)')).click();
  await expect(page.locator('[data-sprint-achievements]')).toHaveAttribute('data-sprint-achievements', '2');
  await expect(results).toHaveCount(0);

  // Из блока скора итоги открываются снова.
  await page.getByRole('button', { name: score.results.open }).click();
  await expect(awarded).toHaveCount(2);
});
