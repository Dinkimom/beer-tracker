import { expect, test } from '@playwright/test';

import { restoreStand, STAND_ADMIN, ui } from './stand';

/**
 * Настройки организации в админке: каждая страница — изменить, сохранить, перезагрузить, увидеть сохранённое.
 * Сценарии независимы: правят разные настройки одной организации стенда.
 */
test.beforeAll(() => restoreStand());

const admin = ui.admin;

test('TC-166: название организации сохраняется и меняется в шапке', async ({ page }) => {
  const renamed = `${STAND_ADMIN.organization} 2`;
  await page.goto('/admin/org');
  const name = page.getByRole('textbox', { name: admin.orgSection.renameLabel });
  await expect(name).toHaveValue(STAND_ADMIN.organization);
  await name.fill(renamed);
  await page.getByRole('button', { name: admin.orgSection.renameSubmit }).click();
  await expect(page.getByRole('banner').first().getByText(renamed, { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByRole('textbox', { name: admin.orgSection.renameLabel })).toHaveValue(renamed);
  await expect(page.getByRole('banner').first().getByText(renamed, { exact: true })).toBeVisible();
});

test('TC-168: сетка планера — число таймслотов и вес сторипоинта сохраняются', async ({ page }) => {
  const timeline = admin.plannerTimeline;
  await page.goto('/admin/planner');
  const save = page.getByRole('button', { name: timeline.save });
  await expect(page.getByRole('radio', { name: timeline.slots3 })).toBeChecked();
  await expect(save).toBeDisabled();

  await page.getByRole('radio', { name: timeline.slots4 }).check();
  await page.getByRole('radio', { name: timeline.unitDay }).check();
  // Превью шкалы пересчитано до сохранения: сторипоинт — рабочий день из четырёх таймслотов.
  await expect(page.getByRole('row').nth(1).getByRole('cell').nth(1)).toHaveText('4');
  const saved = page.waitForResponse((r) => /planner-timeline$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET');
  await save.click();
  expect((await saved).ok()).toBe(true);

  await page.reload();
  await expect(page.getByRole('radio', { name: timeline.slots4 })).toBeChecked();
  await expect(page.getByRole('radio', { name: timeline.unitDay })).toBeChecked();
  await expect(page.getByRole('button', { name: timeline.save })).toBeDisabled();
});

test('TC-169: шаблон колонок ретро — новая колонка, порядок и удаление сохраняются', async ({ page }) => {
  const retro = admin.retroTemplate;
  const added = 'Идеи на спринт';
  await page.goto('/admin/retro');
  // Колонки шаблона: пункты списка с полем названия (пункты бокового меню — тоже listitem).
  const columns = page.getByRole('listitem').filter({ has: page.getByRole('textbox', { name: retro.columnName }) });
  const names = columns.getByRole('textbox', { name: retro.columnName });
  await expect(names).toHaveCount(5);
  const before = await names.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value));

  await page.getByRole('textbox', { name: retro.addColumn }).fill(added);
  await page.getByRole('button', { name: retro.addColumn }).click();
  await expect(names).toHaveCount(6);
  // Новая колонка — последняя: поднять на одну выше, вторую колонку удалить.
  await columns.last().getByRole('button', { name: retro.moveUp }).click();
  await columns.nth(1).getByRole('button', { name: retro.deleteColumn }).click();
  const expected = [before[0], before[2], before[3], added, before[4]];
  const saved = page.waitForResponse((r) => r.request().method() !== 'GET' && /retro/.test(r.url()));
  await page.getByRole('button', { name: retro.save }).click();
  expect((await saved).ok()).toBe(true);

  await page.reload();
  await expect(names).toHaveCount(5);
  expect(await names.evaluateAll((inputs) => inputs.map((input) => (input as HTMLInputElement).value))).toEqual(expected);
  // Договорённости остаются первыми и не удаляются.
  await expect(columns.first().getByRole('button', { name: retro.deleteColumn })).toBeDisabled();
});

test('TC-170: параметры синхронизации сохраняются', async ({ page }) => {
  const sync = admin.syncPage;
  await page.goto('/admin/sync');
  const interval = page.getByLabel(sync.intervalMinutes);
  await expect(interval).toHaveValue('15');
  await interval.fill('30');
  const enabled = page.getByRole('switch', { name: sync.syncEnabled });
  await expect(enabled).toHaveAttribute('aria-checked', 'true');
  await enabled.click();
  const saved = page.waitForResponse((r) => /sync\/settings$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET');
  await page.getByRole('button', { name: sync.save }).click();
  expect((await saved).ok()).toBe(true);

  await page.reload();
  await expect(page.getByLabel(sync.intervalMinutes)).toHaveValue('30');
  await expect(page.getByRole('switch', { name: sync.syncEnabled })).toHaveAttribute('aria-checked', 'false');
});
