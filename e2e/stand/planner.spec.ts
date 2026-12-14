import type { Locator, Page } from '@playwright/test';

import { expect, test } from '@playwright/test';

import { buildDemoBacklogTasks, buildDemoSprintTasks } from '@/lib/demo/demoFixtureSeedTasks';

import { cardPlacement, dragCardToCell, plannedCard, sidebarCard, sidebarTasksTab } from '../swimlane';

import { standOtorvaApi } from './seedOtorva';
import { readStandSeed as seed, restoreStand, ui } from './stand';

/**
 * Планер на встроенном трекере стенда: данные — из otorva (сид из фикстур демо), запись — в otorva и
 * базу планера. Сценарии идут по порядку на одной базе (один воркер), каждый открывает планер заново.
 */
interface OtorvaTask {
  assignee_id: string | null;
  /** Статусы, в которые можно перейти из текущего. */
  available_transitions?: { id: string; name: string }[];
  key: string;
  sprint_ids: number[];
  status_id: string;
}

test.beforeAll(() => restoreStand());

async function openStandPlanner(page: Page): Promise<void> {
  const { boardId, people, sprints } = seed();
  await page.goto(`/planner/${boardId}/sprint/${sprints.current}?tab=board`);
  await expect(sidebarTasksTab(page, ui.sidebar.tabs.tasks)).toBeVisible({ timeout: 60_000 });
  // Строки людей — после загрузки состава; при первом заходе поверх доски — приглашение в онбординг.
  await expect(page.locator(`[data-swimlane="${Object.values(people)[0]}"]`)).toBeVisible();
  const skip = page.getByRole('button', { name: ui.sprintPlanner.onboarding.skip });
  if (await skip.isVisible()) await skip.click();
}

/** Строка свимлейна человека фикстуры: id строки — профиль otorva из сида. */
const laneOf = (email: string): string => seed().people[email] ?? '';

/**
 * Первая ячейка первого целиком видимого дня. Часы стенда настоящие: после загрузки доска сама
 * прокручивается к сегодня — ждём, пока колонки дней не замрут, и целимся в видимое (программная
 * прокрутка двигает шапку и строки по отдельности, и жест промахивается).
 */
async function visibleDayStart(page: Page): Promise<number> {
  const read = () =>
    page.locator('[data-swimlane="__team__"]').evaluate((lane) => {
      const sticky = lane.previousElementSibling?.getBoundingClientRect().right ?? 0;
      const days = [...document.querySelectorAll<HTMLElement>('[data-onboarding-day]')];
      const first = days.find((el) => el.getBoundingClientRect().left >= sticky);
      return `${first?.dataset.onboardingDay ?? 0}@${Math.round(lane.getBoundingClientRect().left)}`;
    });
  const history: string[] = [];
  await expect
    .poll(async () => {
      history.push(await read());
      return history.length >= 3 && history.slice(-3).every((v) => v === history.at(-1));
    }, { intervals: [400] })
    .toBe(true);
  return Number(history.at(-1)?.split('@')[0]) * 3;
}

test('TC-136: задачи спринта приходят из встроенного трекера', async ({ page }) => {
  const { keys } = seed();
  await openStandPlanner(page);

  for (const task of buildDemoSprintTasks()) {
    await expect(page.locator(`[data-task-id="${keys[task.id]}"]`).first()).toBeAttached();
  }
  for (const task of buildDemoBacklogTasks()) {
    await expect(page.locator(`[data-task-id="${keys[task.id]}"]`)).toHaveCount(0);
  }
  // Статусы — из workflow otorva, ключ — текст без ссылки «открыть в трекере». Задача в работе без
  // плана стоит на доске призраком с предложением добавить её в план (TC-190), а не лежит в сайдбаре.
  const inProgressKey = keys['DEMO-101'] ?? '';
  const inProgress = page.locator(`[data-swimlane] [data-task-id="${inProgressKey}"][role="button"]`).first();
  await expect(inProgress).toContainText('в работе');
  await expect(inProgress.getByRole('link')).toHaveCount(0);
  await expect(page.locator(`[data-task-id="${inProgressKey}"] [data-taken-in-work-offer]`)).toBeVisible();
  await expect(sidebarCard(page, inProgressKey)).toHaveCount(0);
});

test('TC-137: раскладка на настоящем бэкенде переживает перезагрузку', async ({ page }) => {
  const key = seed().keys['DEMO-111'] ?? '';
  await openStandPlanner(page);
  const lane = laneOf('ken@demo.local');
  const start = await visibleDayStart(page);

  // Позиция пишется в базу планера сразу после броска; перезагрузка до ответа оборвала бы запрос.
  const saved = page.waitForResponse((r) => r.url().includes('/positions') && r.request().method() === 'POST');
  await dragCardToCell(page, sidebarCard(page, key).first(), lane, start);
  await expect.poll(() => cardPlacement(page, key)).toMatchObject({ lane, start });
  expect((await saved).ok()).toBe(true);

  await page.reload();
  await expect(plannedCard(page, key).first()).toBeVisible({ timeout: 60_000 });
  await expect.poll(() => cardPlacement(page, key)).toMatchObject({ lane, start });
});

test('TC-149: видео-карточка сохраняется в базе планера и переживает перезагрузку', async ({ page }) => {
  // Сеть видеосервиса стенду не нужна: кадр-превью подменяется пустым ответом.
  await page.route('https://i.ytimg.com/**', (route) => route.fulfill({ body: '', contentType: 'image/jpeg' }));
  await openStandPlanner(page);
  const lane = page.locator(`[data-swimlane="${laneOf('ken@demo.local')}"]`);
  const dayIndex = (await visibleDayStart(page)) / 3;
  const videoCard = lane.locator('[data-swimlane-video-card]');

  const saved = page.waitForResponse((r) => /\/comments$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST');
  await expect(async () => {
    const laneBox = await lane.boundingBox();
    const day = await page.locator(`[data-onboarding-day="${dayIndex}"]`).boundingBox();
    if (!laneBox || !day) throw new Error('нет строки или колонки дня');
    await page.mouse.move(day.x + 20, laneBox.y + laneBox.height - 12, { steps: 5 });
    await page.evaluate(() => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', 'https://youtu.be/dQw4w9WgXcQ');
      document.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }));
    });
    await expect(videoCard).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  expect((await saved).ok()).toBe(true);

  await page.reload();
  await expect(videoCard).toBeVisible({ timeout: 60_000 });
  await expect(videoCard).toHaveCount(1);
  await videoCard.click();
  await expect(videoCard.locator('iframe')).toHaveAttribute(
    'src',
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1'
  );
});

/**
 * Точка пустой ячейки строки в видимой части доски. Часы стенда настоящие: призраки «в работе, не в плане»
 * стоят от дня взятия в работу, и какие ячейки ими заняты, зависит от дня запуска.
 */
async function freeLanePoint(lane: Locator): Promise<{ x: number; y: number }> {
  const point = await lane.evaluate((el) => {
    const box = el.getBoundingClientRect();
    const sticky = el.previousElementSibling?.getBoundingClientRect().right ?? 0;
    const days = [...document.querySelectorAll<HTMLElement>('[data-onboarding-day]')]
      .map((day) => day.getBoundingClientRect())
      .filter((day) => day.left >= sticky);
    for (const day of days) {
      for (const y of [box.top + 30, box.top + box.height / 2, box.bottom - 14]) {
        const x = day.left + 20;
        const hit = document.elementFromPoint(x, y);
        if (hit?.closest('[data-swimlane]') !== el) continue;
        if (hit.closest('[data-task-id], [id^="task-comment:"], [data-taken-in-work-offer]')) continue;
        return { x, y };
      }
    }
    return null;
  });
  if (!point) throw new Error('в видимой части строки нет пустой ячейки');
  return point;
}

/**
 * Заметка инструментом «Заметка» в строке человека: клик по пустой ячейке, текст, «Готово» — и POST в базу.
 */
async function createStandNote(page: Page, email: string, text: string): Promise<Locator> {
  const lane = page.locator(`[data-swimlane="${laneOf(email)}"]`);
  // Строки выше заняты призраками и видео-карточкой: нижняя строка уходит за край окна.
  await lane.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await visibleDayStart(page);
  await page
    .getByRole('toolbar')
    .getByRole('button', { name: new RegExp(`^${ui.sprintPlanner.swimlane.placementToolbar.comment}`) })
    .first()
    .click();
  const draft = page.locator('[data-task-id^="local-task-"]').first();
  await expect(async () => {
    const { x, y } = await freeLanePoint(lane);
    await page.mouse.move(x, y, { steps: 5 });
    await page.waitForTimeout(400);
    await page.mouse.down();
    await page.mouse.up();
    await expect(draft).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });

  await draft.locator('[contenteditable="true"], textarea').first().click();
  await page.keyboard.type(text);
  const saved = page.waitForResponse((r) => /\/comments$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST');
  await page.locator('[data-swimlane-draft-save]').getByRole('button', { name: ui.common.confirm }).click();
  expect((await saved).ok()).toBe(true);
  const note = page.locator('[id^="task-comment:"]').filter({ hasText: text });
  await expect(note).toBeVisible();
  return note;
}

/**
 * Своё событие realtime клиент не получает, поэтому реакция раньше жила только во временном слое
 * провайдера: следующая правка заметок (здесь — новая заметка) показывала старый список без неё.
 */
test('TC-186: реакция на заметке не пропадает после правки заметок и перезагрузки', async ({ page }) => {
  const stamp = Date.now();
  await openStandPlanner(page);
  const note = await createStandNote(page, 'guido@demo.local', `Заметка с реакцией ${stamp}`);
  const chip = note.locator('[data-sticky-note-reaction-chip="👍"]');

  await note.hover();
  await note.getByRole('button', { name: ui.comments.addReactionAria }).click();
  const reacted = page.waitForResponse((r) => /\/reactions$/.test(new URL(r.url()).pathname));
  await page.getByRole('button', { name: ui.comments.reactWithAria.replace('{emoji}', '👍') }).click();
  expect((await reacted).ok()).toBe(true);
  await expect(chip).toBeVisible();

  await createStandNote(page, 'linus@demo.local', `Соседняя заметка ${stamp}`);
  await expect(chip).toBeVisible();
  await expect(chip).toHaveAttribute('aria-label', ui.comments.removeReactionAria.replace('{emoji}', '👍'));

  await page.reload();
  await expect(chip).toBeVisible({ timeout: 60_000 });
});

test('TC-138: новая задача из быстрого добавления создаётся во встроенном трекере', async ({ page }) => {
  const { people, sprints } = seed();
  const quickAdd = ui.sprintPlanner.swimlane.quickAddMenu;
  const title = `Задача со стенда ${Date.now()}`;
  await openStandPlanner(page);
  const lane = page.locator(`[data-swimlane="${laneOf('margaret@demo.local')}"]`);

  await page
    .getByRole('toolbar')
    .getByRole('button', { name: new RegExp(`^${ui.sprintPlanner.swimlane.placementToolbar.task}`) })
    .first()
    .click();
  const dialog = page.getByRole('dialog');
  // Строки выше заняты призраками задач «в работе, не в плане» и уводят строку Маргарет за край окна.
  // Прокрутка сдвигает доску и по горизонтали: ячейку ищем после неё.
  await lane.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  await visibleDayStart(page);
  await expect(async () => {
    const { x, y } = await freeLanePoint(lane);
    await page.mouse.move(x, y, { steps: 5 });
    await page.waitForTimeout(400);
    await page.mouse.down();
    await page.mouse.up();
    await expect(dialog.getByRole('menu', { name: quickAdd.modeTablist })).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });

  await dialog.getByRole('menuitem', { name: quickAdd.modeNew }).click();
  await dialog.getByRole('textbox', { name: quickAdd.titlePlaceholder }).fill(title);
  await dialog.getByRole('button', { name: quickAdd.create }).click();
  await expect(dialog).toHaveCount(0);

  // В трекере: задача в очереди доски, в текущем спринте, на человеке строки.
  const otorva = await standOtorvaApi();
  await expect
    .poll(async () => (await otorva<OtorvaTask[]>('GET', `/tasks?q=${encodeURIComponent(title)}`)).length)
    .toBe(1);
  const [created] = await otorva<OtorvaTask[]>('GET', `/tasks?q=${encodeURIComponent(title)}`);
  expect(created).toMatchObject({ assignee_id: people['margaret@demo.local'], sprint_ids: [sprints.current] });
  expect(created?.key).toMatch(/^DEMO-\d+$/);
  await expect(plannedCard(page, created?.key ?? '').first()).toBeVisible();
});

/** Контекстное меню карточки задачи в сайдбаре «Задачи». */
async function openCardMenu(page: Page, key: string): Promise<void> {
  await sidebarCard(page, key).first().click({ button: 'right' });
  await expect(page.getByText(ui.sprintPlanner.contextMenu.changeStatus)).toBeVisible();
}

async function otorvaTask(key: string): Promise<OtorvaTask> {
  const otorva = await standOtorvaApi();
  return otorva<OtorvaTask>('GET', `/tasks/by-key/${key}`);
}

test('TC-139: смена статуса из меню карточки уходит во встроенный трекер', async ({ page }) => {
  const key = seed().keys['DEMO-103'] ?? '';
  await openStandPlanner(page);
  // Workflow otorva по умолчанию линейный: из «беклог» — только в «готово к работе».
  const target = (await otorvaTask(key)).available_transitions?.find((s) => s.name === 'готово к работе');
  expect(target).toBeDefined();

  await openCardMenu(page, key);
  await page.getByText(ui.sprintPlanner.contextMenu.changeStatus).click();
  await page.getByRole('button', { name: 'готово к работе' }).click();

  await expect.poll(async () => (await otorvaTask(key)).status_id).toBe(target?.id);
  await expect(sidebarCard(page, key).first()).toContainText('готово к работе');
});

test('TC-140: перенос задачи в другой спринт меняет состав спринта во встроенном трекере', async ({ page }) => {
  const { keys, sprints } = seed();
  const key = keys['DEMO-109'] ?? '';
  await openStandPlanner(page);

  await openCardMenu(page, key);
  await page.getByText(ui.sprintPlanner.contextMenu.moveToSprint).click();
  // Спринты в подменю — номер и даты; номер спринта на доске стенда — его id в otorva.
  await page.getByRole('button', { name: new RegExp(`^${sprints.next} `) }).click();
  await page.getByText(ui.sprintPlanner.contextMenu.moveToSprintBacklog).click();

  await expect.poll(async () => (await otorvaTask(key)).sprint_ids).toEqual([sprints.next]);
  await expect(page.locator(`[data-task-id="${key}"]`)).toHaveCount(0);
});
