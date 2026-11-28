import type { Page } from '@playwright/test';

import { DEMO_DEV_ERIN } from '@/lib/demo/demoIds';

import { en, expect, openDemoPlanner, test } from '../fixtures';

const quickAdd = en.sprintPlanner.swimlane.quickAddMenu;
const VIDEO_URL = 'https://youtu.be/dQw4w9WgXcQ';
/** Прозрачный PNG 1×1 — вместо кадра с YouTube. */
const PIXEL_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64'
);

/** Сеть видеосервиса в тесте не нужна: превью и плеер подменяются заглушками. */
async function stubVideoService(page: Page): Promise<void> {
  await page.route('https://i.ytimg.com/**', (route) =>
    route.fulfill({ body: PIXEL_PNG, contentType: 'image/png' })
  );
  await page.route('https://www.youtube-nocookie.com/**', (route) =>
    route.fulfill({ body: '<html><body>player</body></html>', contentType: 'text/html' })
  );
}

/** Указатель на свободную ячейку Ken (erin) в четверг 15.10 — колонка дня 2. */
async function hoverFreeCell(page: Page): Promise<void> {
  const lane = await page.locator(`[data-swimlane="${DEMO_DEV_ERIN}"]`).boundingBox();
  const day = await page.locator('[data-onboarding-day="2"]').boundingBox();
  if (!lane || !day) throw new Error('нет строки Ken или колонки четверга');
  await page.mouse.move(day.x + 20, lane.y + 30, { steps: 5 });
}

/** Ctrl+V с текстом в буфере: событие вставки на документе, как при нажатии без фокуса в поле. */
async function pasteText(page: Page, text: string): Promise<void> {
  await page.evaluate((value) => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', value);
    document.dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true, clipboardData }));
  }, text);
}

const kenLane = (page: Page) => page.locator(`[data-swimlane="${DEMO_DEV_ERIN}"]`);

test('TC-146: текст из буфера вставляется заметкой при инструменте «Курсор»', async ({ page }) => {
  await openDemoPlanner(page);
  // Инструмент не выбираем: по умолчанию — курсор.
  await expect(async () => {
    await hoverFreeCell(page);
    await pasteText(page, 'Позвонить подрядчику');
    await expect(kenLane(page).getByText('Позвонить подрядчику')).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(kenLane(page).getByText('Позвонить подрядчику')).toHaveCount(1);

  await test.step('вставка в поле ввода заметку не создаёт', async () => {
    const before = await page.locator('[data-swimlane] [data-task-id^="comment:"]').count();
    await page.evaluate(() => {
      const input = document.createElement('input');
      input.id = 'paste-probe';
      document.body.append(input);
      input.focus();
    });
    await hoverFreeCell(page);
    await pasteText(page, 'не заметка');
    await expect(page.locator('[data-swimlane] [data-task-id^="comment:"]')).toHaveCount(before);
    await page.evaluate(() => document.getElementById('paste-probe')?.remove());
  });
});

test('TC-147: ссылка на видео вставляется карточкой с плеером', async ({ page }) => {
  await stubVideoService(page);
  await openDemoPlanner(page);
  const videoCard = kenLane(page).locator('[data-swimlane-video-card]');
  await expect(async () => {
    await hoverFreeCell(page);
    await pasteText(page, VIDEO_URL);
    await expect(videoCard).toBeVisible({ timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(videoCard).toHaveCount(1);
  await expect(videoCard.locator('img').last()).toHaveAttribute(
    'src',
    'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
  );

  const playerSrc = 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1';
  await test.step('клик запускает видео прямо в карточке', async () => {
    await videoCard.click();
    await expect(videoCard.locator('iframe')).toHaveAttribute('src', playerSrc);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await videoCard.getByRole('button', { name: quickAdd.videoStop }).click();
    await expect(videoCard.locator('iframe')).toHaveCount(0);
  });

  await test.step('«Развернуть» открывает плеер поверх доски', async () => {
    await videoCard.click();
    await videoCard.getByRole('button', { name: quickAdd.videoExpand }).click();
    const player = page.getByRole('dialog').locator('iframe');
    await expect(player).toHaveAttribute('src', playerSrc);
    await expect(videoCard.locator('iframe')).toHaveCount(0);
    await expect(page.getByRole('link', { name: quickAdd.videoOpenOriginal })).toHaveAttribute('href', VIDEO_URL);
    await page.keyboard.press('Escape');
    await expect(player).toHaveCount(0);
  });
});

test('TC-148: ссылка на видео в черновике фото ставит видео-карточку', async ({ page }) => {
  await stubVideoService(page);
  await openDemoPlanner(page);
  await page
    .getByRole('toolbar')
    .getByRole('button', { name: new RegExp(`^${en.sprintPlanner.swimlane.placementToolbar.cards}`) })
    .click();
  const draft = page.locator('[data-swimlane-image-draft]');
  await expect(async () => {
    await hoverFreeCell(page);
    await page.mouse.down();
    await page.mouse.up();
    await expect(draft).toBeVisible({ timeout: 1000 });
  }).toPass();
  await draft.getByPlaceholder(quickAdd.imageCaptionPlaceholder).fill('Демо релиза');

  await pasteText(page, VIDEO_URL);
  await expect(draft).toHaveCount(0);
  const videoCard = kenLane(page).locator('[data-swimlane-video-card]');
  await expect(videoCard).toHaveCount(1);
  await expect(kenLane(page).getByText('Демо релиза')).toBeVisible();
});
