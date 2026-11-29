import { expect, expectSprintTabOpen, openDemoPlanner, openSprintTab, SPRINT_TABS, test } from '../fixtures';

const tabInUrl = (url: string) => new URL(url).searchParams.get('tab');

/**
 * TC-010: каждая вкладка шапки открывает свой экран (доска — последней, чтобы проверить и возврат на неё)
 * и попадает в адрес: по ссылке с `?tab=` открывается сразу нужный экран.
 */
test('TC-010: вкладки шапки переключают экраны и живут в адресе', async ({ page }) => {
  await openDemoPlanner(page);

  for (const tab of [...SPRINT_TABS.filter((key) => key !== 'board'), 'board' as const]) {
    await test.step(tab, async () => {
      await openSprintTab(page, tab);
      // Доска — вкладка по умолчанию, в адрес не пишется.
      expect(tabInUrl(page.url())).toBe(tab === 'board' ? null : tab);
    });
  }

  await test.step('ссылка с вкладкой открывает её экран', async () => {
    await openSprintTab(page, 'metrics');
    await page.reload();
    await expectSprintTabOpen(page, 'metrics');
    expect(tabInUrl(page.url())).toBe('metrics');
  });
});
