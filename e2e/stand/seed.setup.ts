import type { APIRequestContext, Browser } from '@playwright/test';

import fs from 'node:fs';

import { expect, test as setup } from '@playwright/test';

import { buildDemoDevelopers } from '@/lib/demo/demoFixtureSeedTasks';

import { seedStandOtorva } from './seedOtorva';
import {
  restoreStand,
  sessionState,
  snapshotStand,
  STAND_ADMIN,
  STAND_LEAD,
  STAND_LEAD_TEAM,
  STAND_PEOPLE_SECRET,
  STAND_STATES,
  STAND_TEAM,
  ui,
  writeStandSeed,
} from './stand';

/**
 * Сид стенда без интерфейса: организация и первый админ, трекер из фикстур демо, две команды с составом —
 * через API планера и otorva. Вход трёх ролей — формой (сессия — это cookie и токен в хранилище браузера).
 * В конце — снимок `seeded`: к нему спеки возвращают стенд перед своим файлом. Онбординг через
 * интерфейс проверяет `onboarding.spec.ts` на снимке `empty`.
 */

/** Роль каталога планера для человека фикстуры (`roleTitle`) — системные роли базовой миграции. */
const ROLE_SLUG_BY_TITLE: Record<string, string> = { Backend: 'backend', Frontend: 'frontend', Mobile: 'frontend', QA: 'qa' };

async function post<T>(request: APIRequestContext, path: string, data: unknown, trackerToken?: string): Promise<T> {
  const response = await request.post(path, {
    data,
    headers: trackerToken ? { 'X-Tracker-Token': trackerToken } : undefined,
  });
  expect(response.ok(), `POST ${path}: ${response.status()} ${await response.text()}`).toBe(true);
  return (await response.json()) as T;
}

async function signIn(browser: Browser, email: string, secret: string, statePath: string): Promise<void> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto('/auth-setup');
  await page.getByLabel(ui.auth.otorva.emailLabel).fill(email);
  await page.getByLabel(ui.auth.otorva.passwordLabel, { exact: true }).fill(secret);
  await page.keyboard.press('Enter');
  await page.waitForURL((url) => !url.pathname.startsWith('/auth-setup'));
  const state = await sessionState(context);
  await context.close();
  fs.writeFileSync(statePath, JSON.stringify(state));
}

setup('сид стенда: организация, трекер, команды и сессии ролей', async ({ browser, request }) => {
  setup.setTimeout(600_000);
  restoreStand('empty');

  const { token } = await post<{ token: string }>(request, '/api/auth/otorva/session', {
    email: STAND_ADMIN.email,
    firstName: STAND_ADMIN.firstName,
    lastName: STAND_ADMIN.lastName,
    mode: 'register',
    password: STAND_ADMIN.secret,
  });
  const { organization } = await post<{ organization: { id: string } }>(request, '/api/auth/register', {
    orgName: STAND_ADMIN.organization,
    provider: 'otorva',
    token,
    trackerApiBaseUrl: '',
  });

  const otorva = await seedStandOtorva();
  const adminApi = `/api/admin/organizations/${organization.id}`;
  const createTeam = async (title: string, queueKey: string, boardId: number) =>
    (
      await post<{ team: { id: string } }>(
        request,
        `${adminApi}/teams`,
        { title, tracker_board_id: boardId, tracker_queue_key: queueKey },
        token
      )
    ).team.id;
  const addMember = (teamId: string, person: { email: string; id: string; name: string; roleSlug: string }) =>
    post(
      request,
      `${adminApi}/teams/${teamId}/members`,
      { display_name: person.name, email: person.email, role_slug: person.roleSlug, tracker_user_id: person.id },
      token
    );

  const demo = await createTeam(STAND_TEAM, 'DEMO', otorva.boardId);
  const developers = buildDemoDevelopers();
  for (const dev of developers) {
    const email = dev.email ?? dev.id;
    await addMember(demo, {
      email,
      id: otorva.people[email] ?? '',
      name: dev.name,
      roleSlug: ROLE_SLUG_BY_TITLE[dev.roleTitle ?? ''] ?? 'backend',
    });
  }
  const platform = await createTeam(STAND_LEAD_TEAM, 'PLAT', otorva.platform.boardId);
  await addMember(platform, {
    email: STAND_LEAD.email,
    id: otorva.leadId,
    name: `${STAND_LEAD.firstName} ${STAND_LEAD.lastName}`,
    roleSlug: 'teamlead',
  });

  const memberEmail = developers[0]?.email ?? '';
  await signIn(browser, STAND_ADMIN.email, STAND_ADMIN.secret, STAND_STATES.admin);
  await signIn(browser, STAND_LEAD.email, STAND_PEOPLE_SECRET, STAND_STATES.lead);
  await signIn(browser, memberEmail, STAND_PEOPLE_SECRET, STAND_STATES.member);

  writeStandSeed({ ...otorva, memberEmail, organizationId: organization.id, teams: { demo, platform } });
  snapshotStand('seeded');
});
