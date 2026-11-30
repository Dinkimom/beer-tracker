import { en, expect, openDemoPlanner, test } from '../fixtures';

test.use({ demoFixture: 'stress' });

const controls = en.sprintPlanner.controls;

const LONG_FEATURE_TITLE =
  'Checkout redesign: one payment experience across web, iOS and Android with promo codes and saved cards';

/**
 * TC-176: в режиме «По фичам» читаются и фича, и исполнитель. Название идёт одним текстом с ключом на всю
 * ширину колонки, исполнитель стоит слева в подвале карточки — правый край длинной карточки уходит за экран.
 */
test('TC-176: по фичам — название фичи целиком, исполнитель слева в подвале карточки', async ({ page }) => {
  await openDemoPlanner(page);
  await page.getByRole('button', { exact: true, expanded: false, name: controls.viewByAssignees }).click();
  await page.getByRole('dialog').getByRole('option', { exact: true, name: controls.viewByFeatures }).click();

  await test.step('название фичи не обрезано', async () => {
    const title = page.getByText(LONG_FEATURE_TITLE, { exact: true }).first();
    await expect(title).toBeVisible();
    // Блок названия — родитель текста: в нём же иконка типа и ключ.
    const clipped = await title.evaluate((el) => {
      const box = el.parentElement!;
      return box.scrollHeight > box.clientHeight + 1;
    });
    expect(clipped).toBe(false);
  });

  await test.step('исполнитель виден у карточки, которая длиннее экрана', async () => {
    const card = page.locator('#task-DEMO-102');
    const cardBox = (await card.boundingBox())!;
    // Правый край карточки — за границей видимой части доски (дальше — сайдбар).
    const boardBox = (await page.locator('.planner-board-scroll').first().boundingBox())!;
    expect(cardBox.x + cardBox.width).toBeGreaterThan(boardBox.x + boardBox.width);
    await expect(card.getByText('Guido R.', { exact: true })).toBeInViewport();
  });

  await test.step('задача без исполнителя так и подписана', async () => {
    const card = page.locator('#task-DEMO-302');
    await card.scrollIntoViewIfNeeded();
    await expect(card.locator('[data-task-card-unassigned]')).toHaveText(en.task.card.noAssignee);
  });
});
