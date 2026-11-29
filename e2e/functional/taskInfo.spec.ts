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
  await expect(field('deadline')).toContainText('22 Oct 2026');
  await expect(field('tags')).toContainText('checkout');

  // Поля трекера: названия из каталога, человек, ссылка, дата.
  await expect(section(en.sprintPlanner.taskInfo.trackerFields)).toContainText('6');
  await expect(field('approvers')).toContainText('Approvers');
  await expect(field('approvers')).toContainText('Linus Torvalds');
  await expect(field('designLink').getByRole('link')).toHaveAttribute('href', 'https://demo.local/design/checkout-sheet');
  await expect(field('releaseDate')).toContainText('24 Oct 2026');

  // Описание и чеклист приходят детальным запросом.
  await expect(panel.getByText('Replace the full-screen checkout with a bottom sheet.')).toBeVisible();
  await expect(section(en.sprintPlanner.taskInfo.checklist)).toContainText('2/3');
  // Пункт чеклиста отмечается нажатием, счётчик меняется сразу.
  const promo = panel.getByRole('checkbox', { name: 'Promo code field' });
  await expect(promo).toHaveAttribute('aria-checked', 'false');
  await promo.click();
  await expect(promo).toHaveAttribute('aria-checked', 'true');
  await expect(section(en.sprintPlanner.taskInfo.checklist)).toContainText('3/3');
  await promo.click();
  await expect(section(en.sprintPlanner.taskInfo.checklist)).toContainText('2/3');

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
  await expect(panel.getByRole('button', { exact: true, name: en.sprintPlanner.taskInfo.addDescription })).toBeVisible();
  await expect(section(en.sprintPlanner.taskInfo.trackerFields)).toHaveCount(0);
  await expect(section(en.sprintPlanner.taskInfo.checklist)).toHaveCount(0);
  await panel.getByRole('button', { exact: true, name: en.sprintPlanner.taskInfo.close }).click();
  await expect(panel).toHaveCount(0);

  // Заметка панель не открывает.
  await page.locator('[data-swimlane] [data-task-id^="comment:"]').first().dblclick();
  await expect(panel).toHaveCount(0);
});

/** TC-150: связи задачи группами по типу; задача с доски открывает свою панель. */
test('TC-150: связанные задачи сгруппированы по типу и открывают панель', async ({ page }) => {
  await openDemoPlanner(page);
  const panel = page.getByRole('complementary', { name: en.sprintPlanner.taskInfo.title });
  await plannedCard(page, 'DEMO-107').dblclick();

  await expect(panel.getByRole('button', { name: new RegExp(`^${en.sprintPlanner.taskInfo.links}`) })).toContainText('3');
  const blockedBy = panel.locator(`[data-task-info-links="${en.sprintPlanner.links.relationship.blockedBy}"]`);
  await expect(blockedBy.getByRole('listitem')).toHaveCount(2);
  await expect(blockedBy.getByRole('listitem').first()).toContainText('DEMO-102');
  await expect(blockedBy.getByRole('listitem').first()).toContainText('Checkout UI: payment step');
  await expect(blockedBy.getByRole('listitem').first()).toContainText('In progress');

  // Задача вне доски: название и статус из трекера, ссылка в трекер.
  const relates = panel.locator(`[data-task-info-links="${en.sprintPlanner.links.relationship.relates}"]`);
  await expect(relates.getByRole('link')).toContainText('Mobile: biometric confirm');
  await expect(relates.getByRole('link')).toContainText('Open');

  // Задача с доски открывает свою панель.
  await blockedBy.getByRole('button', { name: /DEMO-109/ }).click();
  await expect(panel.getByText('Payments webhook: signature check', { exact: true })).toBeVisible();
  await expect(panel.getByRole('button', { name: new RegExp(`^${en.sprintPlanner.taskInfo.links}`) })).toHaveCount(0);
});

/** TC-151: лента комментариев и истории, вкладки, отправка комментария. */
test('TC-151: активность фильтруется вкладками, комментарий отправляется', async ({ page }) => {
  await openDemoPlanner(page);
  const panel = page.getByRole('complementary', { name: en.sprintPlanner.taskInfo.title });
  await plannedCard(page, 'DEMO-107').dblclick();

  const comments = panel.locator('[data-task-info-activity="comment"]');
  const changes = panel.locator('[data-task-info-activity="change"]');
  await expect(comments).toHaveCount(1);
  await expect(comments.first()).toContainText('Linus Torvalds');
  await expect(comments.first()).toContainText('Promo codes API is ready on staging');
  await expect(changes.first()).toContainText('Status');
  await expect(changes.first()).toContainText('In review');

  const tab = (name: string) => panel.getByRole('tab', { exact: true, name });
  const composer = panel.getByPlaceholder(en.sprintPlanner.taskInfo.commentPlaceholder);
  await tab(en.sprintPlanner.taskInfo.activityFilters.history).click();
  await expect(comments).toHaveCount(0);
  await expect(composer).toHaveCount(0);
  await tab(en.sprintPlanner.taskInfo.activityFilters.comments).click();
  await expect(changes).toHaveCount(0);
  await expect(comments).toHaveCount(1);

  // Кнопки появляются с текстом; Escape очищает поле, панель остаётся.
  const send = panel.getByRole('button', { exact: true, name: en.sprintPlanner.taskInfo.commentSend });
  await expect(send).toHaveCount(0);
  await composer.fill('draft');
  await expect(send).toBeVisible();
  await composer.press('Escape');
  await expect(composer).toHaveValue('');
  await expect(panel).toBeVisible();

  await composer.fill('Checked on iOS 18, works.');
  await send.click();
  await expect(comments).toHaveCount(2);
  await expect(comments.first()).toContainText('Checked on iOS 18, works.');
  await expect(composer).toHaveValue('');
});
