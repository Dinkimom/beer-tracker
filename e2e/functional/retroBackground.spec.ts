import { en, expect, openDemoPlanner, openSprintTab, test } from '../fixtures';

/** TC-189: фон доски ретро выбирается в шапке и остаётся у своего спринта. */
test('TC-189: фон ретро выбирается и сбрасывается', async ({ page }) => {
  await openDemoPlanner(page);
  await openSprintTab(page, 'retro');

  const board = page.getByRole('region', { name: en.retro.boardAria });
  const picker = page.getByRole('radiogroup', { name: en.retro.background.title });
  await expect(board).toHaveAttribute('data-retro-background', 'default');

  await test.step('выбрать градиент', async () => {
    await page.getByRole('button', { name: en.retro.background.title }).click();
    await expect(picker.getByRole('radio', { name: en.retro.background.default })).toBeChecked();
    await picker.getByRole('radio', { name: en.retro.background.names.ocean }).click();
    await expect(board).toHaveAttribute('data-retro-background', 'ocean');
    await expect(picker.getByRole('radio', { name: en.retro.background.names.ocean })).toBeChecked();
  });

  await test.step('фон переживает уход с вкладки', async () => {
    await page.keyboard.press('Escape');
    await openSprintTab(page, 'burndown');
    await openSprintTab(page, 'retro');
    await expect(board).toHaveAttribute('data-retro-background', 'ocean');
  });

  await test.step('вернуть обычный фон', async () => {
    await page.getByRole('button', { name: en.retro.background.title }).click();
    await picker.getByRole('radio', { name: en.retro.background.default }).click();
    await expect(board).toHaveAttribute('data-retro-background', 'default');
  });
});
