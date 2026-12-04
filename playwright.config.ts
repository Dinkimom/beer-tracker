import { defineConfig } from '@playwright/test';

/**
 * Регресс-набор на `/demo/planner` (фикстуры, замороженные часы, без логина).
 * Функциональные спеки — `e2e/functional`, визуальные — `e2e/visual` (эталоны снимаются только в Linux-образе
 * Playwright: `pnpm e2e:visual`). Как запускать и разбирать падения — docs/AGENT_TESTING_GUIDE.md и скилл `regress`.
 *
 * Сервер — production-сборка (`scripts/e2e/server.sh`, порт E2E_PORT, по умолчанию 3200): Playwright собирает
 * и поднимает её сам, а если на порту уже кто-то отвечает — берёт его. Не dev: тот компилирует страницы при
 * первом заходе и держит 4–8 ГБ, прогон шёл в разы дольше. `E2E_BASE_URL` — свой адрес, без запуска сервера.
 * Демо работает без БД и трекера.
 */
const isCi = Boolean(process.env.CI);
const port = Number(process.env.E2E_PORT ?? 3200);
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

/** Опции фикстуры `e2e/fixtures.ts`, которые задаются на уровне проекта. */
interface ProjectOptions {
  demoFixture: 'default' | 'load' | 'stress';
  language: 'en' | 'ru';
}

export default defineConfig<ProjectOptions>({
  expect: {
    timeout: 10_000,
    toHaveScreenshot: {
      animations: 'disabled',
      caret: 'hide',
      // Прогоны в одном образе детерминированы (48/48 без единого пикселя разницы). Любой допуск по площади
      // прячет регресс: переименование вкладки «Roadmap» → «Road map» сдвигает ~0,1% кадра и проходило при 0,2%.
      // Цветовой допуск на пиксель (`threshold`) — по умолчанию.
      maxDiffPixels: 0,
      scale: 'css',
    },
  },
  forbidOnly: isCi,
  fullyParallel: true,
  outputDir: 'e2e/.results/artifacts',
  projects: [
    { name: 'functional', testDir: 'e2e/functional' },
    { name: 'visual', testDir: 'e2e/visual' },
    { name: 'audit', testDir: 'e2e/audit' },
    // Русский длиннее английского: обрезка и переносы прячутся в нём; плюс английские фразы мимо перевода.
    { name: 'audit-ru', testDir: 'e2e/audit', use: { language: 'ru' } },
    // Неудобные данные (длинные названия, много людей, нет оценок) на самом длинном языке.
    { name: 'audit-ru-stress', testDir: 'e2e/audit', use: { demoFixture: 'stress', language: 'ru' } },
    // Материал для скилла ui-audit, не проверка: только с E2E_TOUR=1 (pnpm e2e:tour).
    { name: 'tour', testDir: 'e2e/tour' },
    // Скорость отрисовки на большой доске в Chromium и WebKit (Safari): только с E2E_PERF=1 и в один поток
    // (pnpm e2e:perf) — соседние спеки делят процессор и портят замер.
    { name: 'perf', testDir: 'e2e/perf', use: { demoFixture: 'load' } },
    { name: 'perf-webkit', testDir: 'e2e/perf', use: { browserName: 'webkit', demoFixture: 'load' } },
  ],
  reporter: [
    [isCi ? 'github' : 'list'],
    ['html', { open: 'never', outputFolder: 'e2e/.results/report' }],
    // Машиночитаемый итог для агента (скилл regress): статусы, ретраи, пути к expected/actual/diff.
    ['json', { outputFile: 'e2e/.results/results.json' }],
  ],
  retries: isCi ? 1 : 0,
  // Одинаковый путь эталона на любой ОС: снимки валидны только из Linux-образа, см. e2e/visual.
  snapshotPathTemplate: '{testDir}/__screenshots__/{testFilePath}/{arg}{ext}',
  testDir: 'e2e',
  use: {
    baseURL,
    deviceScaleFactor: 1,
    locale: 'en-US',
    screenshot: 'only-on-failure',
    timezoneId: 'Europe/Moscow',
    trace: 'retain-on-failure',
    viewport: { height: 1050, width: 1680 },
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: `bash scripts/e2e/server.sh ${port}`,
        reuseExistingServer: true,
        // Сборка на раннере CI — до пары минут.
        timeout: 300_000,
        url: `${baseURL}/demo/planner`,
      },
  workers: isCi ? 4 : undefined,
});
