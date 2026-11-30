import { expect, test } from '@playwright/test';

import { restoreStand, ui } from './stand';

test.beforeAll(() => restoreStand());

/**
 * TC-157: настройки трекера в админке. Форма интеграции собирается из срезов состояния (платформа, поля,
 * тестирование, статусы) — первый тест проходит по её вкладкам и переключает режим тестирования без сохранения,
 * TC-174 сохраняет (файл возвращает стенд к снимку, следующим спекам конфиг не мешает).
 */
test('TC-157: настройки трекера — подключение, вкладки интеграции и режим тестирования', async ({ page }) => {
  const integration = ui.admin.plannerIntegration;
  await page.goto('/admin/tracker');
  await expect(page.getByRole('button', { name: ui.admin.trackerSection.saveSettings })).toBeVisible();

  await page.getByRole('tab', { name: ui.admin.tracker.tabIntegration }).click();
  await expect(page.getByRole('tab', { name: integration.subtab.processSetup })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('heading', { name: integration.fieldMappingTitle })).toBeVisible();

  await test.step('режим тестирования меняет набор сопоставляемых полей', async () => {
    const flow = page.getByRole('radiogroup', { name: integration.testingFlowAria });
    const embedded = flow.getByRole('radio', { name: integration.embeddedMode });
    const standalone = flow.getByRole('radio', { name: integration.standaloneMode });
    const mappedFields = page
      .getByRole('heading', { name: integration.fieldMappingTitle })
      .locator('xpath=following-sibling::div[1]/div');

    await embedded.click();
    await expect(embedded).toHaveAttribute('aria-checked', 'true');
    const embeddedCount = await mappedFields.count();

    await standalone.click();
    await expect(standalone).toHaveAttribute('aria-checked', 'true');
    await expect(embedded).toHaveAttribute('aria-checked', 'false');
    // Отдельные QA-задачи: полей оценки и исполнителя тестирования нет.
    await expect(mappedFields).toHaveCount(embeddedCount - 2);
    await expect(page.getByRole('button', { name: integration.footer.save })).toBeEnabled();
  });

  await test.step('вкладка статусов', async () => {
    await page.getByRole('tab', { name: integration.subtab.statusesMapping }).click();
    await expect(page.getByRole('tab', { name: integration.subtab.statusesMapping })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    await expect(page.getByRole('heading', { name: integration.fieldMappingTitle })).toHaveCount(0);
    // Статусы — из воркфлоу встроенного трекера, а не из API Яндекс Трекера (тот ответил бы ошибкой).
    await expect(page.getByText(/беклог/i).first()).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: /Organization Id|yandex/i })).toHaveCount(0);
  });
});

test('TC-174: режим тестирования в интеграции сохраняется', async ({ page }) => {
  const integration = ui.admin.plannerIntegration;
  await page.goto('/admin/tracker/integration');
  const flow = page.getByRole('radiogroup', { name: integration.testingFlowAria });
  await expect(flow.getByRole('radio', { name: integration.embeddedMode })).toHaveAttribute('aria-checked', 'true');
  await flow.getByRole('radio', { name: integration.standaloneMode }).click();

  const saved = page.waitForResponse(
    (r) => /tracker-integration$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET'
  );
  await page.getByRole('button', { name: integration.footer.save }).click();
  expect((await saved).ok()).toBe(true);
  await expect(page.getByText(integration.saved)).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole('radiogroup', { name: integration.testingFlowAria }).getByRole('radio', { name: integration.standaloneMode })
  ).toHaveAttribute('aria-checked', 'true');
});
