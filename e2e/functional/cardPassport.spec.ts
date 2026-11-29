import { en, expect, openDemoPlanner, test } from '../fixtures';
import { plannedCard } from '../swimlane';

/** TC-152: сводка задачи — по кнопке «Подробнее», которая появляется под карточкой при долгом наведении. */
test('TC-152: кнопка под карточкой показывает сводку задачи', async ({ page }) => {
  await openDemoPlanner(page);
  const reveal = page.getByTestId('task-passport-reveal').first();
  const passport = page.getByTestId('task-passport').first();

  // Долгое наведение: только кнопка, сводки ещё нет.
  await plannedCard(page, 'DEMO-107').hover();
  await expect(reveal).toBeVisible();
  await expect(reveal).toHaveText(en.taskPassport.show);
  await expect(passport).toHaveCount(0);

  // По нажатию — сводка: полное название, поля, теги и подсказка.
  await reveal.click();
  await expect(passport).toBeVisible();
  await expect(passport).toContainText('DEMO-107');
  await expect(passport).toContainText('Mobile: checkout sheet');
  await expect(passport).toContainText('John Carmack');
  await expect(passport).toContainText('mobile, checkout');
  await expect(passport).toContainText(en.taskPassport.openHint);

  // Курсор ушёл — сводка закрылась; у следующей карточки снова сначала кнопка.
  await plannedCard(page, 'DEMO-104').hover();
  await expect(reveal).toBeVisible();
  await expect(passport).toHaveCount(0);

  // У заметки кнопки нет.
  await page.locator('[data-swimlane] [data-task-id^="comment:"]').first().hover();
  await page.waitForTimeout(1500);
  await expect(reveal).toHaveCount(0);

  // Открытое меню карточки кнопку не показывает.
  await plannedCard(page, 'DEMO-104').click({ button: 'right' });
  await expect(page.getByRole('button', { name: en.sprintPlanner.contextMenu.taskInfo })).toBeVisible();
  await plannedCard(page, 'DEMO-104').hover({ force: true });
  await page.waitForTimeout(1500);
  await expect(reveal).toHaveCount(0);
});
