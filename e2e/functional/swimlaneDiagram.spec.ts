import { DEMO_DEV_ERIN } from '@/lib/demo/demoIds';

import { en, expect, openDemoPlanner, test } from '../fixtures';

const quickAdd = en.sprintPlanner.swimlane.quickAddMenu;
const toolbar = en.sprintPlanner.swimlane.placementToolbar;

/**
 * TC-181: схема сохраняется сама — кнопки «Сохранить» нет, статус в шапке окна.
 * У Ken (erin) свободен четверг 15.10 — колонка дня 2.
 */
test('TC-181: схема сохраняется сама после паузы в рисовании', async ({ page }) => {
  await openDemoPlanner(page);
  const cardsButton = page.getByRole('toolbar').getByRole('button', { name: new RegExp(`^${toolbar.cards}`) });
  await cardsButton.click();
  await page.getByRole('radiogroup', { name: toolbar.cardsMenu }).getByRole('radio', { name: toolbar.diagram }).click();

  const lane = await page.locator(`[data-swimlane="${DEMO_DEV_ERIN}"]`).boundingBox();
  const day = await page.locator('[data-onboarding-day="2"]').boundingBox();
  if (!lane || !day) throw new Error('нет строки Ken или колонки четверга');
  const draft = page.locator('[data-swimlane-diagram-draft]');
  await expect(async () => {
    await page.mouse.move(day.x + 20, lane.y + 30, { steps: 5 });
    await page.mouse.down();
    await page.mouse.up();
    await expect(draft).toBeVisible({ timeout: 1000 });
  }).toPass();
  await draft.getByRole('textbox', { name: quickAdd.diagramNamePlaceholder }).fill('Схема сервиса');
  await draft.getByRole('textbox', { name: quickAdd.diagramNamePlaceholder }).press('Enter');

  const editor = page.getByRole('dialog', { name: quickAdd.diagramEditorTitle });
  await expect(editor).toBeVisible();
  const status = editor.getByRole('status');
  await expect(editor.getByRole('button', { name: en.common.save })).toHaveCount(0);
  const saveState = editor.locator('[data-diagram-save-state]');
  // Первые мгновения Excalidraw подгоняет камеру — это загрузка, не правка; статус появляется после неё.
  await expect(status).toHaveText(quickAdd.diagramEditorSaved);

  const preview = page.getByRole('img', { name: 'Схема сервиса' });

  await test.step('прямоугольник на холсте сохраняется без кнопки', async () => {
    const canvas = editor.locator('canvas.interactive');
    const box = await canvas.boundingBox();
    if (!box) throw new Error('нет холста Excalidraw');
    await editor.getByRole('radio', { name: 'Rectangle' }).check({ force: true });
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 120, box.y + box.height / 2 + 80, { steps: 5 });
    await page.mouse.up();
    // Пауза в рисовании — «Сохранение…», затем «Сохранено».
    await expect(status).toHaveText(quickAdd.diagramEditorSaving);
    await expect(saveState).toHaveAttribute('data-diagram-save-state', 'saved');
    await expect(status).toHaveText(quickAdd.diagramEditorSaved);
  });

  await test.step('после закрытия карточка показывает нарисованное', async () => {
    await editor.getByRole('button', { name: quickAdd.diagramEditorClose }).click();
    await expect(editor).toHaveCount(0);
    await expect(preview).toBeVisible();
    // Растр с запасом: на широкой карточке и в масштабе доски превью не мылится.
    await expect
      .poll(() => preview.evaluate((img: HTMLImageElement) => Math.max(img.naturalWidth, img.naturalHeight)))
      .toBe(2048);
  });

  await test.step('удаление и сразу закрытие — хвост сохраняется вдогонку', async () => {
    await preview.click();
    await expect(status).toHaveText(quickAdd.diagramEditorSaved);
    // Клавиатура Excalidraw — после клика по холсту (угол пустой: камера подогнана под фигуру).
    await editor.locator('canvas.interactive').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await expect(saveState).toHaveAttribute('data-diagram-save-state', 'pending');
    await editor.getByRole('button', { name: quickAdd.diagramEditorClose }).click();
    await expect(editor).toHaveCount(0);
    await expect(preview).toHaveCount(0);
  });
});
