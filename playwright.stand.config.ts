import { defineConfig } from '@playwright/test';

/**
 * Стенд регресса на встроенном трекере otorva (`pnpm e2e:stand`, scripts/e2e/stand.sh): пустые база планера
 * и otorva, настоящий вход, настоящая запись в трекер. Спеки — `e2e/stand`. Сначала сид (`seed.setup.ts`):
 * организация, трекер из фикстур демо, команды, сессии ролей и снимок данных `seeded`. Каждая спека перед
 * своим файлом возвращает стенд к снимку (`restoreStand`), поэтому порядок файлов не важен, а сохранять
 * можно. База одна на всех, поэтому один воркер; ретраев нет — внутри файла шаги идут на общих данных.
 */
const port = Number(process.env.E2E_STAND_PORT ?? 3100);

export default defineConfig<{ language: 'en' | 'ru' }>({
  expect: { timeout: 15_000 },
  forbidOnly: Boolean(process.env.CI),
  fullyParallel: false,
  outputDir: 'e2e/.results/stand/artifacts',
  projects: [
    { name: 'stand-seed', testMatch: 'seed.setup.ts' },
    {
      dependencies: ['stand-seed'],
      name: 'stand',
      testMatch: '*.spec.ts',
      // Сессия админа организации; другая роль — `test.use({ storageState: STAND_STATES.lead })`.
      use: { storageState: 'e2e/.results/stand/admin-state.json' },
    },
    // Аудит интерфейса админки (`admin.audit.ts`): только чтение, в Linux-образе — `stand.sh audit`.
    ...(['ru', 'en'] as const).map((language) => ({
      dependencies: ['stand-seed'],
      fullyParallel: true,
      name: language === 'ru' ? 'stand-audit' : 'stand-audit-en',
      // Аудит только читает, поэтому повтор безопасен: на раннере CI экран под нагрузкой может не уложиться в таймаут.
      retries: process.env.CI ? 1 : 0,
      testMatch: 'admin.audit.ts',
      use: { language, storageState: 'e2e/.results/stand/admin-state.json' },
    })),
  ],
  reporter: [
    [process.env.CI ? 'github' : 'list'],
    ['html', { open: 'never', outputFolder: 'e2e/.results/stand/report' }],
  ],
  retries: 0,
  testDir: 'e2e/stand',
  // Сервер — production-сборка (scripts/e2e/server.sh), страницы не компилируются при заходе.
  timeout: 60_000,
  use: {
    baseURL: `http://localhost:${port}`,
    locale: 'ru-RU',
    screenshot: 'only-on-failure',
    timezoneId: 'Europe/Moscow',
    trace: 'retain-on-failure',
    viewport: { height: 1050, width: 1680 },
  },
  workers: 1,
});
