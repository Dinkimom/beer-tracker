import { kkMessages } from '@/lib/i18n/messages/kk';

import { en, expect, openDemoPlanner, test } from '../fixtures';

const kk = kkMessages;

/** TC-143: язык интерфейса переключается в настройках, в том числе на казахский. */
test('TC-143: смена языка на казахский', async ({ page }) => {
  await openDemoPlanner(page);
  await page.getByRole('button', { name: en.header.actions.settings }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { exact: true, name: en.settings.tabs.general }).click();

  await dialog.getByRole('button', { name: en.header.languageNames.en }).click();
  await page.getByText(en.header.languageNames.kk, { exact: true }).click();

  await expect(dialog.getByRole('tab', { exact: true, name: kk.settings.tabs.general })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'kk');
  await page.keyboard.press('Escape');
  await expect(page.getByText(kk.header.sprintTabs.board, { exact: true }).first()).toBeVisible();
});
