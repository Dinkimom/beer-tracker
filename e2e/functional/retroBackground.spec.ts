import { en, expect, openDemoPlanner, openSprintTab, test } from '../fixtures';

const ONE_PIXEL_PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==';

/** TC-189: фон доски ретро выбирается в шапке и остаётся у своего спринта. */
test('TC-189: фон ретро выбирается, сбрасывается, берётся из фото и своей картинки', async ({ page }) => {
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

  await test.step('фото из набора', async () => {
    await picker.getByRole('radio', { name: en.retro.background.names.lake }).click();
    await expect(board).toHaveAttribute('data-retro-background', 'lake');
    await expect(board).toHaveCSS('background-image', /retro-backgrounds\/lake\.webp/);
    // На картинке колонка — по высоте содержимого: растянутая на всю доску закрывала кадр.
    const columnHeight = (await page.getByRole('region', { name: en.retro.presets.glad }).boundingBox())?.height ?? 0;
    const boardHeight = (await board.boundingBox())?.height ?? 0;
    expect(columnHeight).toBeGreaterThan(0);
    expect(columnHeight).toBeLessThan(boardHeight / 2);
  });

  await test.step('своя картинка загружается, выбирается и удаляется', async () => {
    const custom = picker.getByRole('radio', { name: en.retro.background.names.custom });
    await expect(custom).toHaveCount(0);
    await picker.getByLabel(en.retro.background.upload, { exact: true }).setInputFiles({
      buffer: Buffer.from(ONE_PIXEL_PNG, 'base64'),
      mimeType: 'image/png',
      name: 'background.png',
    });
    await expect(board).toHaveAttribute('data-retro-background', 'custom');
    await expect(board).toHaveCSS('background-image', /data:image\/jpeg/);
    await expect(custom).toBeChecked();

    await picker.getByRole('radio', { name: en.retro.background.names.ocean }).click();
    await expect(custom).not.toBeChecked();
    await custom.click();
    await expect(board).toHaveAttribute('data-retro-background', 'custom');

    await picker.getByRole('button', { name: en.retro.background.removeImage }).click();
    await expect(board).toHaveAttribute('data-retro-background', 'default');
    await expect(custom).toHaveCount(0);
  });
});
