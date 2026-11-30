import { en, expect, openDemoPlanner, test } from '../fixtures';

const controls = en.sprintPlanner.controls;

/**
 * TC-178: режим «По фичам» читает роадмэп. В демо строка фичи DEMO-10 — направление «Checkout redesign»,
 * последняя его полоса кончается 13.11, позже спринта. Эпик «Fiscal export fixes» стоит в роадмэпе
 * на неделях спринта, а на доске его нет — он предложен рядом с «Add feature».
 */
test('TC-178: по фичам — срок по роадмэпу и строки, которых ждёт план', async ({ page }) => {
  await openDemoPlanner(page);
  await page.getByRole('button', { exact: true, expanded: false, name: controls.viewByAssignees }).click();
  await page.getByRole('dialog').getByRole('option', { exact: true, name: controls.viewByFeatures }).click();

  await test.step('срок фичи в шапке строки', async () => {
    const term = page.locator('[data-feature-plan-term]');
    await expect(term).toHaveCount(1);
    await expect(term).toHaveText('Planned until 11/13');
    await expect(term).toHaveAttribute('data-feature-plan-term', 'later');
  });

  await test.step('строка роадмэпа, которой нет на доске, ставится кликом', async () => {
    const suggestions = page.locator('[data-plan-suggestion]');
    await expect(suggestions).toHaveCount(1);
    await expect(suggestions).toHaveText('Fiscal export fixes');
    await suggestions.click();
    await expect(suggestions).toHaveCount(0);
    await expect(page.getByRole('button', { exact: true, name: 'Fiscal export fixes' })).toBeVisible();
  });
});
