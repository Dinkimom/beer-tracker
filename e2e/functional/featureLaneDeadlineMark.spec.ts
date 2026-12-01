import { en, expect, openDemoPlanner, test } from '../fixtures';

test.use({ demoFixture: 'stress' });

const controls = en.sprintPlanner.controls;

/**
 * TC-179: срок фичи по роадмэпу отмечен на сетке её строки. В стресс-данных фича DEMO-20 — направление
 * «Receipts & invoices», его последняя полоса кончается в пятницу 23.10, последний рабочий день спринта.
 */
test('TC-179: по фичам — отметка срока по роадмэпу на сетке строки', async ({ page }) => {
  await openDemoPlanner(page);
  const marks = page.locator('[data-feature-plan-deadline]');
  await expect(marks).toHaveCount(0);

  await page.getByRole('button', { exact: true, expanded: false, name: controls.viewByAssignees }).click();
  await page.getByRole('dialog').getByRole('option', { exact: true, name: controls.viewByFeatures }).click();

  // Срок DEMO-10 позже спринта — отметка только у DEMO-20.
  await expect(page.locator('[data-feature-plan-term="endsInSprint"]')).toHaveText('Planned until 10/23 · this sprint');
  await expect(marks).toHaveCount(1);
  const mark = page.locator('[data-swimlane="DEMO-20"] [data-feature-plan-deadline="2026-10-23"]');
  await expect(mark).toHaveText('Plan: 10/23');

  // Черта стоит на правом краю сетки строки: 23.10 — последний рабочий день спринта. Сетка растягивается
  // по ширине после первой раскладки — под нагрузкой разовый замер ловил её недорисованной.
  await mark.scrollIntoViewIfNeeded();
  const lane = page.locator('[data-swimlane="DEMO-20"]');
  await expect
    .poll(async () => {
      const laneBox = (await lane.boundingBox())!;
      const lineBox = (await mark.boundingBox())!;
      return Math.abs(laneBox.x + laneBox.width - (lineBox.x + lineBox.width));
    })
    .toBeLessThanOrEqual(3);
});
