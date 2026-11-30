import path from 'node:path';

import { openDemoPlanner, openSprintTab, SPRINT_TABS, test, type Theme } from '../fixtures';

import { expectKnownFindings } from './known';

/**
 * Аудит интерфейса: детекторы (`detectors.ts`) по каждому экрану шапки в обеих темах.
 * Известные проблемы — e2e/audit/known/<язык>[-stress]/<экран>-<тема>.json (ключ «правило · элемент» → сколько раз).
 * Язык и данные — из проекта: `audit` (en), `audit-ru` (ru), `audit-ru-stress` (ru, стресс-фикстура).
 * Падает на новых находках и на исчезнувших (исправил — убери из списка: `pnpm e2e:audit:update`) — `known.ts`.
 * Только в Linux-образе, как визуальные: обрезка текста зависит от шрифтов.
 */
test.skip(process.platform !== 'linux', 'аудит — в Linux-образе: pnpm e2e:audit');
test.use({ frozenClock: true });
// axe и настоящие наведения по каждому виду кнопки: 5–15 с на экран, под параллельной нагрузкой — дольше.
test.setTimeout(90_000);

const KNOWN_DIR = path.join(__dirname, 'known');
const THEMES: Theme[] = ['light', 'dark'];

for (const theme of THEMES) {
  test.describe(theme, () => {
    test.use({ theme });

    for (const tab of SPRINT_TABS) {
      test(`${tab}`, async ({ demoFixture, language, page }, testInfo) => {
        await openDemoPlanner(page);
        if (tab !== 'board') await openSprintTab(page, tab);
        await page.waitForLoadState('networkidle');
        await page.mouse.move(0, 0);

        const variant = demoFixture === 'stress' ? `${language}-stress` : language;
        await expectKnownFindings(page, testInfo, {
          file: path.join(KNOWN_DIR, variant, `${tab}-${theme}.json`),
          label: `${tab} (${theme})`,
          language,
          updateCommand: 'pnpm e2e:audit:update',
        });
      });
    }
  });
}
