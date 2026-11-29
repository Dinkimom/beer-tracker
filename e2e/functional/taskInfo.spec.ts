import { en, expect, openDemoPlanner, test } from '../fixtures';
import { plannedCard } from '../swimlane';

/** TC-050: панель задачи — сведения, поля трекера, чеклист; открывается двойным кликом по карточке. */
test('TC-050: панель задачи показывает поля, чеклист и открывается двойным кликом', async ({ page }) => {
  await openDemoPlanner(page);
  const panel = page.getByRole('complementary', { name: en.sprintPlanner.taskInfo.title });
  const field = (id: string) => panel.locator(`[data-task-info-field="${id}"]`);
  const section = (title: string) => panel.getByRole('button', { name: new RegExp(`^${title}`) });

  await plannedCard(page, 'DEMO-107').dblclick();
  await expect(panel).toBeVisible();
  await expect(panel.getByText('Mobile: checkout sheet', { exact: true })).toBeVisible();

  // Сведения: встроенные поля с подписями.
  await expect(field('assignee')).toContainText('John Carmack');
  await expect(field('qaEngineer')).toContainText(en.sprintPlanner.taskInfo.notSet);
  await expect(field('storyPoints')).toContainText('5');
  await expect(field('deadline')).toContainText('Oct 22, 2026');
  await expect(field('tags')).toContainText('checkout');

  // Поля трекера: названия из каталога, человек, ссылка, дата.
  await expect(section(en.sprintPlanner.taskInfo.trackerFields)).toContainText('6');
  await expect(field('approvers')).toContainText('Approvers');
  await expect(field('approvers')).toContainText('Linus Torvalds');
  await expect(field('designLink').getByRole('link')).toHaveAttribute('href', 'https://demo.local/design/checkout-sheet');
  await expect(field('releaseDate')).toContainText('Oct 24, 2026');

  // Описание и чеклист приходят детальным запросом.
  await expect(panel.getByText('Replace the full-screen checkout with a bottom sheet.')).toBeVisible();
  await expect(section(en.sprintPlanner.taskInfo.checklist)).toContainText('2/3');
  await expect(panel.getByText('Promo code field', { exact: true })).toBeVisible();

  // Блок сворачивается по заголовку.
  await section(en.sprintPlanner.taskInfo.details).click();
  await expect(field('assignee')).toHaveCount(0);
  await expect(field('approvers')).toBeVisible();
  await section(en.sprintPlanner.taskInfo.details).click();
  await expect(field('assignee')).toBeVisible();

  // У задачи без данных поля планирования остаются — прочерком; блока полей трекера и чеклиста нет.
  await panel.getByRole('button', { exact: true, name: en.sprintPlanner.taskInfo.close }).click();
  await plannedCard(page, 'DEMO-109').dblclick();
  await expect(panel.getByText('Payments webhook: signature check', { exact: true })).toBeVisible();
  await expect(field('deadline')).toContainText(en.sprintPlanner.taskInfo.notSet);
  await expect(section(en.sprintPlanner.taskInfo.trackerFields)).toHaveCount(0);
  await expect(section(en.sprintPlanner.taskInfo.checklist)).toHaveCount(0);
  await panel.getByRole('button', { exact: true, name: en.sprintPlanner.taskInfo.close }).click();
  await expect(panel).toHaveCount(0);

  // Заметка панель не открывает.
  await page.locator('[data-swimlane] [data-task-id^="comment:"]').first().dblclick();
  await expect(panel).toHaveCount(0);
});
