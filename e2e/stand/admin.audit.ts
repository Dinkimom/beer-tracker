import type { Page } from '@playwright/test';

import fs from 'node:fs';
import path from 'node:path';

import { test as base, expect } from '@playwright/test';

import { STORAGE_KEYS } from '@/hooks/localStorage/storageKeys';
import { enMessages } from '@/lib/i18n/messages/en';
import { ruMessages } from '@/lib/i18n/messages/ru';

import { expectKnownFindings } from '../audit/known';

import { readStandSeed } from './stand';

/**
 * Аудит админки на стенде: детекторы демо-аудита (`e2e/audit/detectors.ts` — axe, обрезка, перекрытия,
 * правила кнопок, непереведённые строки) по каждой странице, вкладке и окну админки, в обеих темах, на русском
 * (`stand-audit`) и английском (`stand-audit-en`). Известные проблемы — e2e/stand/known/<язык>/<экран>-<тема>.json.
 * Кадр каждого экрана — в e2e/.results/stand/admin/<язык>/ для разбора глазами.
 * Запуск — `bash scripts/e2e/stand.sh audit` на стенде с данными (Linux-образ: обрезка зависит от шрифтов).
 * Ничего не сохраняет, поэтому идёт параллельно и стенд к снимку не возвращает — это делает скрипт до запуска.
 */
type Language = 'en' | 'ru';
type Messages = typeof ruMessages;

const MESSAGES = { en: enMessages as unknown as Messages, ru: ruMessages };
const THEMES = ['light', 'dark'] as const;
const KNOWN_DIR = path.join(__dirname, 'known');
const SHOTS_DIR = 'e2e/.results/stand/admin';

const test = base.extend<{ language: Language }>({ language: ['ru', { option: true }] });

test.skip(process.platform !== 'linux', 'аудит — в Linux-образе: bash scripts/e2e/stand.sh audit');
test.describe.configure({ mode: 'parallel' });

interface Screen {
  name: string;
  path: () => string;
  /** Довести страницу до состояния (открыть окно) после загрузки. */
  prepare?: (page: Page, ui: Messages) => Promise<void>;
}

const teamPath = () => `/admin/teams/${readStandSeed().teams.demo}`;

const SCREENS: Screen[] = [
  { name: 'org', path: () => '/admin/org' },
  { name: 'teams', path: () => '/admin/teams' },
  {
    name: 'teams-new',
    path: () => '/admin/teams',
    prepare: async (page, ui) => {
      await page.getByRole('button', { name: ui.admin.newTeamForm.openButton }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  },
  { name: 'team', path: teamPath },
  {
    name: 'team-add-member',
    path: teamPath,
    prepare: async (page, ui) => {
      await page.getByRole('button', { name: ui.admin.teamMembers.addOpenButton }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  },
  { name: 'members', path: () => '/admin/members' },
  {
    name: 'members-add',
    path: () => '/admin/members',
    prepare: async (page, ui) => {
      await page.getByRole('button', { name: ui.admin.membersPage.inviteOpenButton }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  },
  {
    name: 'members-edit',
    path: () => '/admin/members',
    prepare: async (page, ui) => {
      const edit = ui.admin.membersPage.editAria.replace('{name}', '');
      await page.getByRole('button', { name: new RegExp(`^${edit}`) }).nth(1).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  },
  { name: 'tracker', path: () => '/admin/tracker' },
  {
    name: 'tracker-integration',
    path: () => '/admin/tracker?tab=integration',
    // Форма после загрузки полей трекера сама сбрасывает сопоставления с полями, которых у него нет
    // (у встроенного — `qaEngineer` из умолчаний): ждём, пока список это покажет.
    prepare: async (page) => {
      await expect(page.getByText('qaEngineer', { exact: true })).toHaveCount(0);
    },
  },
  {
    name: 'tracker-statuses',
    path: () => '/admin/tracker?tab=integration',
    prepare: async (page, ui) => {
      await page.getByRole('tab', { name: ui.admin.plannerIntegration.subtab.statusesMapping }).click();
      await expect(page.getByText(/беклог/i).first()).toBeVisible();
    },
  },
  { name: 'roles', path: () => '/admin/roles' },
  {
    name: 'roles-system',
    path: () => '/admin/roles',
    prepare: async (page, ui) => {
      await page.getByRole('tab', { name: new RegExp(`^${ui.admin.rolesPage.tabSystem}`) }).click();
      await expect(page.getByRole('table')).toBeVisible();
    },
  },
  {
    name: 'roles-new',
    path: () => '/admin/roles',
    prepare: async (page, ui) => {
      await page.getByRole('button', { name: ui.admin.rolesPage.createOpenButton }).click();
      await expect(page.getByRole('dialog')).toBeVisible();
    },
  },
  { name: 'planner', path: () => '/admin/planner' },
  { name: 'retro', path: () => '/admin/retro' },
  { name: 'sync', path: () => '/admin/sync' },
];

for (const theme of THEMES) {
  for (const screen of SCREENS) {
    test(`${screen.name} (${theme})`, async ({ language, page }, testInfo) => {
      const problems: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') problems.push(`console.error: ${message.text()}`);
      });
      page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
      page.on('response', (response) => {
        if (response.status() >= 400) problems.push(`HTTP ${response.status()}: ${response.url()}`);
      });
      await page.addInitScript(
        (values) => {
          for (const [key, value] of Object.entries(values)) window.localStorage.setItem(key, JSON.stringify(value));
        },
        { [STORAGE_KEYS.LANGUAGE]: language, [STORAGE_KEYS.THEME]: theme }
      );

      await page.goto(screen.path());
      // Плашка Next.js Dev Tools есть только у dev-сервера — в кадр и под детекторы не идёт.
      await page.addStyleTag({ content: 'nextjs-portal { display: none !important; }' });
      await page.waitForLoadState('networkidle');
      await screen.prepare?.(page, MESSAGES[language]);
      await page.waitForLoadState('networkidle');
      await page.mouse.move(0, 0);
      // Окно появляется с анимацией, вкладка под ушедшим курсором меняет фон: кадр и детекторы — после переходов,
      // иначе окно полупрозрачное, а выбранная вкладка без подсветки. Отменённый переход (элемент перерисовался)
      // отклоняет `finished` с AbortError — он тоже закончен.
      await page.evaluate(() =>
        Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => undefined)))
      );
      const shot = path.join(SHOTS_DIR, language, `${screen.name}-${theme}.png`);
      fs.mkdirSync(path.dirname(shot), { recursive: true });
      await page.screenshot({ fullPage: true, path: shot });

      await expectKnownFindings(page, testInfo, {
        file: path.join(KNOWN_DIR, language, `${screen.name}-${theme}.json`),
        label: `${screen.name} (${theme}, ${language})`,
        language,
        updateCommand: 'E2E_AUDIT_UPDATE=1 bash scripts/e2e/stand.sh audit',
      });
      expect(problems, 'ни ошибок в консоли браузера, ни ответов 4xx/5xx').toEqual([]);
    });
  }
}
