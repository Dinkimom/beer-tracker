import type { Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { buildDemoDevelopers } from '@/lib/demo/demoFixtureSeedTasks';

import { readStandSeed, restoreStand, STAND_LEAD, STAND_LEAD_TEAM, STAND_STATES, STAND_TEAM, ui } from './stand';

/**
 * Команды, состав, роли и пользователи в админке: изменить, сохранить, перезагрузить — и там, где правка
 * меняет доступ, проверить его другой ролью. Шаги идут по порядку на общих данных файла.
 */
test.describe.configure({ mode: 'serial' });
test.beforeAll(() => restoreStand());

const admin = ui.admin;
const LEAD_NAME = `${STAND_LEAD.firstName} ${STAND_LEAD.lastName}`;
const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '');

/**
 * Ответ на запись в API админки. Списки обновляются раньше ответа сервера, поэтому перед перезагрузкой
 * и проверкой другой ролью запись надо дождаться — иначе страница прочитает данные до неё.
 */
async function written(page: Page, method: 'DELETE' | 'PATCH', act: () => Promise<void>): Promise<void> {
  const response = page.waitForResponse(
    (r) => r.request().method() === method && new URL(r.url()).pathname.startsWith('/api/admin/')
  );
  await act();
  expect((await response).ok()).toBe(true);
}

const editTeamLink = (page: Page, title: string) =>
  page.getByRole('link', { name: fill(admin.teamRow.editTeam, { title }) });

test('TC-167: роль организации создаётся, назначается участнику команды и удаляется', async ({ page }) => {
  const roles = admin.rolesPage;
  const title = 'Аналитик';
  await page.goto('/admin/roles');
  await page.getByRole('button', { name: roles.createOpenButton }).click();
  const form = page.getByRole('dialog');
  await form.getByLabel(roles.createTitleLabel).fill(title);
  await form.getByRole('button', { name: roles.createSubmit }).click();
  await expect(page.getByText(roles.createSuccess)).toBeVisible();
  await expect(page.getByRole('tab', { name: new RegExp(`^${roles.tabOrganization} 1$`) })).toBeVisible();

  await test.step('роль есть в выборе роли участника команды и сохраняется за ним', async () => {
    const dev = buildDemoDevelopers()[0];
    await page.goto(`/admin/teams/${readStandSeed().teams.demo}`);
    const row = page.getByRole('listitem').filter({ hasText: dev?.name ?? '' });
    await row.getByRole('button').first().click();
    await written(page, 'PATCH', () => page.getByRole('option', { exact: true, name: title }).click());
    await page.reload();
    await expect(page.getByRole('listitem').filter({ hasText: dev?.name ?? '' }).getByRole('button', { name: title })).toBeVisible();
  });

  await test.step('удаление роли сбрасывает её у участника', async () => {
    await page.goto('/admin/roles');
    await page.getByRole('button', { name: fill(roles.deleteAria, { title }) }).click();
    // Подтверждение — в самой строке таблицы, не окном.
    await written(page, 'DELETE', () => page.getByRole('button', { exact: true, name: roles.delete }).click());
    await expect(page.getByRole('tab', { name: new RegExp(`^${roles.tabOrganization} 0$`) })).toBeVisible();
    await page.goto(`/admin/teams/${readStandSeed().teams.demo}`);
    await expect(page.getByRole('button', { name: title })).toHaveCount(0);
  });
});

test('TC-172: настройки команды и состав — название сохраняется, участник удаляется из команды', async ({ page }) => {
  const renamed = 'Демо 2';
  const removed = buildDemoDevelopers().at(-1)?.name ?? '';
  await page.goto(`/admin/teams/${readStandSeed().teams.demo}`);
  await page.getByLabel(admin.teamSettings.nameLabel).fill(renamed);
  await page.getByRole('button', { name: admin.teamSettings.save }).click();
  await expect(page.getByText(admin.teamDetail.saved)).toBeVisible();

  await page.getByRole('button', { name: fill(admin.teamMemberRow.removeAria, { name: removed }) }).click();
  await written(page, 'DELETE', () =>
    page.getByRole('dialog').getByRole('button', { name: admin.teamDetail.removeMemberConfirmBtn }).click()
  );
  await expect(page.getByText(removed)).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: renamed })).toBeVisible();
  await expect(page.getByText(removed)).toHaveCount(0);

  await test.step('команда под новым названием — в списке и в выборе команды, вернуть название', async () => {
    await page.goto('/admin/teams');
    await expect(editTeamLink(page, renamed)).toBeVisible();
    await page.goto('/select-board');
    await expect(page.getByRole('button', { name: new RegExp(renamed) }).first()).toBeVisible();
    await page.goto(`/admin/teams/${readStandSeed().teams.demo}`);
    await page.getByLabel(admin.teamSettings.nameLabel).fill(STAND_TEAM);
    await page.getByRole('button', { name: admin.teamSettings.save }).click();
    await expect(page.getByText(admin.teamDetail.saved)).toBeVisible();
  });
});

test('TC-173: права администратора выдаются пользователю и открывают ему админку', async ({ browser, page }) => {
  const members = admin.membersPage;
  await page.goto('/admin/members');
  const row = page.getByRole('listitem').filter({ hasText: LEAD_NAME });
  await row.getByRole('button', { name: members.orgRoleMember }).click();
  await written(page, 'PATCH', () => page.getByRole('option', { name: members.orgRoleOrgAdmin }).click());
  await page.reload();
  await expect(page.getByRole('listitem').filter({ hasText: LEAD_NAME }).getByRole('button', { name: members.orgRoleOrgAdmin })).toBeVisible();

  await test.step('новый администратор видит команды в админке', async () => {
    const context = await browser.newContext({ storageState: STAND_STATES.lead });
    const asLead = await context.newPage();
    await asLead.goto('/admin/teams');
    await expect(editTeamLink(asLead, STAND_LEAD_TEAM)).toBeVisible();
    await context.close();
  });
});

test('TC-171: команда выключается и удаляется', async ({ page }) => {
  await page.goto('/admin/teams');
  const row = page.getByRole('listitem').filter({ has: editTeamLink(page, STAND_LEAD_TEAM) });

  await test.step('выключенной команды нет в выборе команды', async () => {
    await written(page, 'PATCH', () => row.getByRole('switch').click());
    await page.goto('/select-board');
    await expect(page.getByRole('button', { name: new RegExp(STAND_TEAM) }).first()).toBeVisible();
    await expect(page.getByRole('button', { name: new RegExp(STAND_LEAD_TEAM) })).toHaveCount(0);
  });

  await test.step('удалённой команды нет в списке и после перезагрузки', async () => {
    await page.goto('/admin/teams');
    await row.getByRole('button', { name: admin.teamRow.delete }).click();
    await written(page, 'DELETE', () =>
      page.getByRole('dialog').getByRole('button', { name: admin.teamsPage.deleteTeamConfirm }).click()
    );
    await expect(editTeamLink(page, STAND_LEAD_TEAM)).toHaveCount(0);
    await page.reload();
    await expect(editTeamLink(page, STAND_TEAM)).toBeVisible();
    await expect(editTeamLink(page, STAND_LEAD_TEAM)).toHaveCount(0);
  });
});

test('TC-175: пользователь удаляется и больше не может открыть планер', async ({ browser, page }) => {
  const members = admin.membersPage;
  await page.goto('/admin/members');
  await page.getByRole('button', { name: fill(members.deleteAria, { name: LEAD_NAME }) }).click();
  await written(page, 'DELETE', () => page.getByRole('dialog').getByRole('button', { name: ui.common.delete }).click());
  await expect(page.getByText(LEAD_NAME)).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(LEAD_NAME)).toHaveCount(0);

  const context = await browser.newContext({ storageState: STAND_STATES.lead });
  const asLead = await context.newPage();
  await asLead.goto('/');
  await asLead.waitForURL(/\/(auth-setup|login)/);
  await context.close();
});
