import { expect, test } from '@playwright/test';

import { readStandSeed, restoreStand, STAND_LEAD_TEAM, STAND_STATES, STAND_TEAM, ui } from './stand';

/**
 * TC-164: в админку пускают только администратора организации. Роль каталога «Тимлид» и членство
 * в команде прав в админке не дают — ни страниц, ни API.
 */
test.beforeAll(() => restoreStand());

test('TC-164: админ видит все команды организации', async ({ page }) => {
  await page.goto('/admin/teams');
  for (const team of [STAND_TEAM, STAND_LEAD_TEAM]) {
    await expect(page.getByRole('link', { name: `Редактировать команду «${team}»` })).toBeVisible();
  }
});

for (const role of ['lead', 'member'] as const) {
  test.describe(`без прав администратора: ${role}`, () => {
    test.use({ storageState: STAND_STATES[role] });

    test('TC-164: страницы и API админки закрыты', async ({ page }) => {
      const { organizationId } = readStandSeed();
      for (const path of ['/admin', '/admin/teams', '/admin/tracker']) {
        await page.goto(path);
        await expect(page.getByRole('heading', { name: ui.errors.forbiddenTitle })).toBeVisible();
      }
      const teams = await page.request.get(`/api/admin/organizations/${organizationId}/teams`);
      expect(teams.status()).toBe(403);
    });
  });
}
