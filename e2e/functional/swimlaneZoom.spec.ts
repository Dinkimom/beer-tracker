import type { Page } from '@playwright/test';

import { STORAGE_KEYS } from '@/hooks/localStorage/storageKeys';
import { DEMO_DEV_DANA } from '@/lib/demo/demoIds';

import { en, expect, openDemoPlanner, test } from '../fixtures';
import { cardPlacement, dragCardToCell, plannedCard, resizeHandle } from '../swimlane';

/** Масштаб свимлейна колесом с Ctrl (TC-182), его сохранение с местом на доске (TC-183) ресайз (TC-184) и ряд при переносе (TC-196) в масштабе. */

const zoomLabel = en.sprintPlanner.swimlane.zoom;

function zoomPill(page: Page) {
  return page.getByRole('group', { name: zoomLabel.label });
}

/** Левый край колонки второго дня в шапке и в сетке строки — должны совпадать при любом масштабе. */
function headerVsGridDayEdge(page: Page): Promise<number> {
  return page.evaluate(() => {
    const header = document.querySelector('[data-onboarding-day="1"]')!.getBoundingClientRect();
    const lane = document.querySelector('[data-swimlane]')!.getBoundingClientRect();
    const days = document.querySelectorAll('[data-onboarding-day]').length;
    return Math.abs(header.left - (lane.left + lane.width / days));
  });
}

/**
 * Самый большой зазор между концом стрелки связи и ближайшей карточкой, px.
 * Стрелки react-xarrows считаются по экрану: без поправки на масштаб концы уезжают на 10+ px.
 */
function worstArrowEndGap(page: Page): Promise<number> {
  return page.evaluate(() => {
    const cards = [...document.querySelectorAll('[data-swimlane] [data-task-id][role="button"]')].map((e) => e.getBoundingClientRect());
    const gap = (x: number, y: number) => Math.min(...cards.map((r) =>
      Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom))));
    const paths = [...document.querySelectorAll<SVGPathElement>('[data-planner-swimlanes-lanes] svg path')]
      // Иконки внутри карточек — не стрелки.
      .filter((path) => !path.closest('[data-task-id]') && path.getTotalLength() > 40);
    return Math.max(0, ...paths.map((path) => {
      const m = path.getScreenCTM()!;
      const end = path.getPointAtLength(path.getTotalLength());
      return gap(end.x * m.a + m.e, end.y * m.d + m.f);
    }));
  });
}

/**
 * Толщина линии стрелки связи на экране, px: масштабируется вместе с доской. Слой стрелок рисуется в px экрана
 * (обратный масштаб), поэтому `stroke-width` — уже экранная толщина; getScreenCTM при CSS zoom врёт.
 */
function arrowStrokeOnScreen(page: Page): Promise<number> {
  return page.evaluate(() => {
    const path = [...document.querySelectorAll<SVGPathElement>('[data-planner-swimlanes-lanes] svg path')]
      .find((p) => !p.closest('[data-task-id]') && p.getTotalLength() > 40)!;
    return Number.parseFloat(path.getAttribute('stroke-width')!);
  });
}

async function cardWidth(page: Page, key: string): Promise<number> {
  const box = await plannedCard(page, key).boundingBox();
  if (!box) throw new Error(`нет карточки ${key}`);
  return box.width;
}

test('TC-182: Ctrl + колесо плавно меняет масштаб доски, клик по проценту возвращает 100%', async ({ page }) => {
  await openDemoPlanner(page);
  const fullWidth = await cardWidth(page, 'DEMO-104');
  const fullStroke = await arrowStrokeOnScreen(page);
  await expect(zoomPill(page)).toContainText('100%');

  await test.step('Ctrl + колесо вниз — доска уменьшается', async () => {
    const box = await plannedCard(page, 'DEMO-104').boundingBox();
    if (!box) throw new Error('нет карточки DEMO-104');
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, 120);
    await page.keyboard.up('Control');
    await expect(zoomPill(page)).toContainText('84%');
    await expect.poll(() => cardWidth(page, 'DEMO-104')).toBeLessThan(fullWidth * 0.9);
    await expect.poll(() => headerVsGridDayEdge(page)).toBeLessThan(1);
    await expect.poll(() => worstArrowEndGap(page)).toBeLessThan(5);
    // Стрелки уменьшаются вместе с карточками, а не остаются прежней толщины.
    await expect.poll(() => arrowStrokeOnScreen(page)).toBeLessThan(fullStroke * 0.9);
  });

  await test.step('перенос в уменьшенном масштабе кладёт карточку в ячейку под курсором', async () => {
    await dragCardToCell(page, plannedCard(page, 'DEMO-104'), DEMO_DEV_DANA, 6);
    await expect.poll(() => cardPlacement(page, 'DEMO-104')).toEqual({ lane: DEMO_DEV_DANA, length: 3, start: 6 });
  });

  await test.step('клик по проценту — снова 100%', async () => {
    await zoomPill(page).getByRole('button', { name: zoomLabel.resetTitle }).click();
    await expect(zoomPill(page)).toContainText('100%');
    await expect.poll(() => cardWidth(page, 'DEMO-104')).toBeCloseTo(fullWidth, 0);
    await expect.poll(() => headerVsGridDayEdge(page)).toBeLessThan(1);
  });
});

test('TC-182: плашка масштаба видна сразу, «−» и «+» меняют масштаб ступенями', async ({ page }) => {
  await openDemoPlanner(page);
  const fullWidth = await cardWidth(page, 'DEMO-104');
  const zoomOut = zoomPill(page).getByRole('button', { name: new RegExp(`^${zoomLabel.zoomOut} `) });
  const zoomIn = zoomPill(page).getByRole('button', { name: new RegExp(`^${zoomLabel.zoomIn} `) });
  await expect(zoomPill(page)).toContainText('100%');
  // Подсказка называет жест колесом — так о нём узнают.
  await expect(zoomOut).toHaveAccessibleName(/\+scroll/);

  await zoomOut.click();
  await expect(zoomPill(page)).toContainText('90%');
  await expect.poll(() => cardWidth(page, 'DEMO-104')).toBeCloseTo(fullWidth * 0.9, 0);
  await expect.poll(() => headerVsGridDayEdge(page)).toBeLessThan(1);

  await zoomIn.click();
  await zoomIn.click();
  await expect(zoomPill(page)).toContainText('110%');
  await expect.poll(() => cardWidth(page, 'DEMO-104')).toBeCloseTo(fullWidth * 1.1, 0);

  await zoomIn.click();
  await expect(zoomPill(page)).toContainText('125%');
  await zoomIn.click();
  await expect(zoomPill(page)).toContainText('150%');
  await expect(zoomIn).toBeDisabled();
});

test('TC-182: Ctrl + = / − / 0 масштабируют доску, а не страницу', async ({ page }) => {
  await openDemoPlanner(page);
  const fullWidth = await cardWidth(page, 'DEMO-104');
  const pageZoom = () => page.evaluate(() => window.visualViewport?.scale ?? 1);

  await page.keyboard.press('Control+Minus');
  await expect(zoomPill(page)).toContainText('90%');
  await expect.poll(() => cardWidth(page, 'DEMO-104')).toBeCloseTo(fullWidth * 0.9, 0);
  await page.keyboard.press('Control+Minus');
  await expect(zoomPill(page)).toContainText('75%');
  await page.keyboard.press('Control+Equal');
  await expect(zoomPill(page)).toContainText('90%');
  await page.keyboard.press('Control+Digit0');
  await expect(zoomPill(page)).toContainText('100%');
  await expect.poll(() => cardWidth(page, 'DEMO-104')).toBeCloseTo(fullWidth, 0);
  expect(await pageZoom()).toBe(1);

  await test.step('в поле поиска клавиши не трогают масштаб доски', async () => {
    await page.getByPlaceholder(en.sprintPlanner.controls.searchPlaceholder).focus();
    await page.keyboard.press('Control+Minus');
    await expect(zoomPill(page)).toContainText('100%');
  });
});

test('TC-182: щипок тачпада в Safari масштабирует доску, а не страницу', async ({ page }) => {
  await openDemoPlanner(page);
  const fullWidth = await cardWidth(page, 'DEMO-104');
  // Safari шлёт на щипок gesturestart / gesturechange / gestureend со `scale` от начала щипка, а не колесо с Ctrl.
  const prevented = await page.evaluate(async () => {
    const frame = document.querySelector<HTMLElement>('.planner-board-frame')!;
    const pinch = (type: string, scale: number) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.assign(event, { clientX: 800, clientY: 450, scale });
      frame.dispatchEvent(event);
      return event.defaultPrevented;
    };
    const results = [pinch('gesturestart', 1)];
    for (const scale of [0.9, 0.8, 0.7]) {
      results.push(pinch('gesturechange', scale));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    results.push(pinch('gestureend', 0.7));
    return results;
  });
  // Без preventDefault Safari растянул бы всю страницу своим масштабом.
  expect(prevented.every(Boolean)).toBe(true);
  await expect(zoomPill(page)).toContainText('70%');
  await expect.poll(() => cardWidth(page, 'DEMO-104')).toBeCloseTo(fullWidth * 0.7, 0);
  await expect.poll(() => headerVsGridDayEdge(page)).toBeLessThan(1);
  await expect.poll(() => worstArrowEndGap(page)).toBeLessThan(5);
});

test('TC-182: во время жеста доска не пересчитывается — масштаб ставится один раз в конце', async ({ page }) => {
  await openDemoPlanner(page);
  // Шаги колеса без пауз, как прокрутка мышью; меряем, что успело попасть в раскладку до конца жеста.
  const during = await page.evaluate(async () => {
    const frame = document.querySelector<HTMLElement>('.planner-board-frame')!;
    const scroller = frame.querySelector('.planner-board-scroll')!;
    const readZoom = () => getComputedStyle(frame).getPropertyValue('--planner-zoom').trim() || '1';
    const before = readZoom();
    (window as unknown as { zoomChanges: number }).zoomChanges = 0;
    scroller.addEventListener('planner-zoom-change', () => {
      (window as unknown as { zoomChanges: number }).zoomChanges += 1;
    });
    const nativeFrame = window.requestAnimationFrame.bind(window);
    const nextFrame = () => new Promise((resolve) => nativeFrame(resolve));
    // Медленная машина, как раннер CI: кадр доски приходит позже паузы конца жеста, хотя колесо крутят без перерыва.
    window.requestAnimationFrame = (callback) => window.setTimeout(() => nativeFrame(callback), 200);
    const changes = () => (window as unknown as { zoomChanges: number }).zoomChanges;
    // Карточка и стрелки в кадре: в конце жеста растянутая картинка сменяется настоящей раскладкой.
    const look = () => {
      const card = document.querySelector('[data-swimlane] [data-task-id][role="button"]')!.getBoundingClientRect();
      // Низ панели над доской: шапка дней растёт с масштабом, панель — вместе с ней, а не рывком в конце.
      const panel = document.querySelector('[data-planner-days-header]')!.closest('.floating-toolbar-glass')!.getBoundingClientRect();
      return {
        left: card.left,
        // Стрелки скрыты, пока меняется масштаб (TC-188): старая раскладка стрелок в кадр не попадает.
        arrowsHidden: [...document.querySelectorAll('[data-arrow-layer]')].every((layer) => getComputedStyle(layer).visibility === 'hidden'),
        panelBottom: panel.bottom,
        top: card.top,
        width: card.width,
      };
    };
    for (let step = 0; step < 6; step++) {
      frame.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 800, clientY: 450, ctrlKey: true, deltaY: 20 }));
      // Следующий шаг — сразу за кадром доски.
      await new Promise((resolve) => window.requestAnimationFrame(resolve));
    }
    window.requestAnimationFrame = nativeFrame;
    const gesture = { after: readZoom(), before, changes: changes() };
    let stretched = look();
    for (let frames = 0; changes() === 0 && frames < 120; frames++) {
      stretched = look();
      await nextFrame();
    }
    return { gesture, settled: look(), stretched };
  });
  expect(during.gesture).toEqual({ after: during.gesture.before, before: during.gesture.before, changes: 0 });
  // В кадре, где ставится настоящий масштаб, карточка на том же месте, что в растяжении, а стрелки ещё скрыты.
  for (const key of ['left', 'panelBottom', 'top', 'width'] as const) {
    expect(Math.abs(during.settled[key] - during.stretched[key])).toBeLessThan(1.5);
  }
  expect(during.stretched.arrowsHidden).toBe(true);
  expect(during.settled.arrowsHidden).toBe(true);
  // Кадром позже стрелки пересчитаны под новый масштаб и показаны.
  await expect.poll(() => arrowStrokeOnScreen(page)).toBeCloseTo(2.5 * 0.84, 1);
  await expect(zoomPill(page)).toContainText('84%');
  await expect.poll(() => page.evaluate(() => (window as unknown as { zoomChanges: number }).zoomChanges)).toBe(1);
  await expect.poll(() => headerVsGridDayEdge(page)).toBeLessThan(1);
  await expect.poll(() => worstArrowEndGap(page)).toBeLessThan(5);
});

/** Слои стрелок связей видны (во время жеста масштаба и ресайза карточки их прячут). */
function arrowsVisible(page: Page): Promise<boolean> {
  return page.evaluate(() =>
    [...document.querySelectorAll('[data-arrow-layer]')].every((layer) => getComputedStyle(layer).visibility !== 'hidden')
  );
}

test('TC-188: пока меняется размер, стрелок нет; после — они у своих карточек', async ({ page }) => {
  await openDemoPlanner(page);
  await expect.poll(() => arrowsVisible(page)).toBe(true);

  await test.step('жест масштаба: стрелки скрыты с первого шага, после жеста — на местах', async () => {
    const hiddenDuringGesture = await page.evaluate(async () => {
      const frame = document.querySelector<HTMLElement>('.planner-board-frame')!;
      const hidden: boolean[] = [];
      for (let step = 0; step < 4; step++) {
        frame.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 800, clientY: 450, ctrlKey: true, deltaY: 30 }));
        await new Promise((resolve) => requestAnimationFrame(resolve));
        hidden.push([...document.querySelectorAll('[data-arrow-layer]')].every((layer) => getComputedStyle(layer).visibility === 'hidden'));
      }
      return hidden;
    });
    expect(hiddenDuringGesture).toEqual([true, true, true, true]);
    await expect(page.getByRole('group', { name: zoomLabel.label })).toBeVisible();
    await expect.poll(() => arrowsVisible(page)).toBe(true);
    await expect.poll(() => worstArrowEndGap(page)).toBeLessThan(5);
  });

  await test.step('медленный жест с паузами и кнопки: стрелки не мигают между шагами, появляются один раз в конце', async () => {
    // Паузы длиннее паузы фиксации масштаба (150 мс): каждый шаг — отдельный «конец жеста».
    const shownBetweenSteps = await page.evaluate(async () => {
      const frame = document.querySelector<HTMLElement>('.planner-board-frame')!;
      const anyShown = () => [...document.querySelectorAll('[data-arrow-layer]')].some((layer) => getComputedStyle(layer).visibility !== 'hidden');
      let shownFrames = 0;
      let watching = true;
      const watch = () => {
        if (!watching) return;
        if (anyShown()) shownFrames += 1;
        requestAnimationFrame(watch);
      };
      frame.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 800, clientY: 450, ctrlKey: true, deltaY: 30 }));
      await new Promise((resolve) => requestAnimationFrame(resolve));
      requestAnimationFrame(watch);
      for (let step = 0; step < 3; step++) {
        await new Promise((resolve) => setTimeout(resolve, 220));
        frame.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 800, clientY: 450, ctrlKey: true, deltaY: -30 }));
      }
      watching = false;
      return shownFrames;
    });
    expect(shownBetweenSteps).toBe(0);
    const zoomIn = zoomPill(page).getByRole('button', { name: new RegExp(`^${zoomLabel.zoomIn} `) });
    await zoomIn.click();
    await expect.poll(() => arrowsVisible(page)).toBe(false);
    await zoomIn.click();
    await expect.poll(() => arrowsVisible(page)).toBe(true);
    await expect.poll(() => worstArrowEndGap(page)).toBeLessThan(5);
  });

  await test.step('ресайз карточки со связью: стрелки скрыты, пока тянут, после — у новой длины', async () => {
    const card = plannedCard(page, 'DEMO-103');
    const widthBefore = await cardWidth(page, 'DEMO-103');
    await card.hover();
    const box = await resizeHandle(page, 'DEMO-103', 'right').boundingBox();
    if (!box) throw new Error('нет правой ручки DEMO-103');
    const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 40, from.y, { steps: 6 });
    await expect.poll(() => arrowsVisible(page)).toBe(false);
    await page.mouse.move(from.x + 90, from.y, { steps: 6 });
    await page.mouse.up();
    await expect.poll(() => cardWidth(page, 'DEMO-103')).toBeGreaterThan(widthBefore);
    await expect.poll(() => arrowsVisible(page)).toBe(true);
    await expect.poll(() => worstArrowEndGap(page)).toBeLessThan(5);
  });
});

function boardScroll(page: Page) {
  return page.locator('.planner-board-scroll').first().evaluate((el) => ({ left: Math.round(el.scrollLeft), top: Math.round(el.scrollTop) }));
}

test('TC-183: масштаб и место на доске переживают перезагрузку', async ({ page }) => {
  await openDemoPlanner(page);
  const board = page.locator('.planner-board-scroll').first();
  const box = await board.boundingBox();
  if (!box) throw new Error('нет доски');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

  await test.step('уменьшить и прокрутить', async () => {
    await page.keyboard.down('Control');
    await page.mouse.wheel(0, 120);
    await page.keyboard.up('Control');
    await expect(zoomPill(page)).toContainText('84%');
    await page.mouse.wheel(400, 0);
    await expect.poll(() => boardScroll(page).then((s) => s.left)).toBeGreaterThan(300);
  });

  const before = await boardScroll(page);
  // Позиция пишется после паузы в прокрутке.
  await expect.poll(() => page.evaluate((key) => localStorage.getItem(key), STORAGE_KEYS.BOARD_SCROLL_POSITIONS)).not.toBeNull();

  await test.step('после перезагрузки — тот же масштаб и то же место', async () => {
    await page.reload();
    await expect(zoomPill(page)).toContainText('84%');
    await expect.poll(() => boardScroll(page)).toEqual(before);
    await expect.poll(() => headerVsGridDayEdge(page)).toBeLessThan(1);
  });
});

/** Заметка с ручкой высоты в демо-фикстуре. */
const NOTE_ID = 'comment:demo-note-2';

/** Тянет нижнюю ручку заметки на `dy` px экрана вниз и возвращает высоту заметки в px доски (без масштаба). */
async function stretchNote(page: Page, dy: number): Promise<number> {
  const note = page.locator(`[data-swimlane] [data-task-id="${NOTE_ID}"]`).first();
  await note.hover();
  const box = await note.getByRole('separator', { name: en.task.taskBar.resizeBottomTitle }).boundingBox();
  if (!box) throw new Error('нет нижней ручки заметки');
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let step = 1; step <= 8; step++) await page.mouse.move(from.x, from.y + (dy * step) / 8);
  await page.mouse.up();
  return note.evaluate((el) => (el as HTMLElement).offsetHeight);
}

test('TC-184: высота заметки в уменьшенном масштабе меняется вслед за курсором', async ({ page, context }) => {
  const DRAG = 150;
  await openDemoPlanner(page);
  const atFullSize = await stretchNote(page, DRAG);

  // Свежая страница — исходная раскладка демо; уменьшаем и тянем на то же расстояние в масштабе доски.
  const zoomed = await context.newPage();
  await openDemoPlanner(zoomed);
  const board = await zoomed.locator('.planner-board-scroll').first().boundingBox();
  if (!board) throw new Error('нет доски');
  await zoomed.mouse.move(board.x + board.width / 2, board.y + board.height / 2);
  await zoomed.keyboard.down('Control');
  // До нижней границы 50%: без поправки на масштаб заметка отстаёт от курсора вдвое и не дотягивается до строки.
  await zoomed.mouse.wheel(0, 600);
  await zoomed.keyboard.up('Control');
  await expect(zoomPill(zoomed)).toContainText('50%');

  expect(await stretchNote(zoomed, DRAG / 2)).toBe(atFullSize);
});

test.describe('ручные ряды', () => {
  test.use({ storage: { [STORAGE_KEYS.SWIMLANE_AUTO_ARRANGE]: false } });

  /** Ряд карточки в своей строке по её верху, без учёта масштаба. */
  function cardRow(page: Page, key: string, zoom: number): Promise<number> {
    return plannedCard(page, key).evaluate((el, scale) => {
      const lane = el.closest<HTMLElement>('[data-swimlane]')!;
      const top = (el.getBoundingClientRect().top - lane.getBoundingClientRect().top) / scale;
      return Math.round((top - Number(lane.dataset.swimlaneLayerOrigin)) / Number(lane.dataset.swimlaneLayerPitch));
    }, zoom);
  }

  // Второй ряд (индекс 1) занят дальше по строке, но свободен в начале. `lift` — на сколько px доски карточку держат
  // выше ряда: на 50% без поправки на масштаб верх второго ряда считался первым, на 150% второй — новым третьим.
  for (const { button, clicks, lift, zoom } of [
    { button: zoomLabel.zoomOut, clicks: 4, lift: 28, zoom: 0.5 },
    { button: zoomLabel.zoomIn, clicks: 3, lift: 0, zoom: 1.5 },
  ]) {
    test(`TC-196: в масштабе ${zoom * 100}% карточка встаёт в ряд, над которым её отпустили`, async ({ page }) => {
      await openDemoPlanner(page);
      const step = zoomPill(page).getByRole('button', { name: new RegExp(`^${button} `) });
      for (let click = 0; click < clicks; click++) await step.click();
      await expect(zoomPill(page)).toContainText(`${zoom * 100}%`);
      await expect.poll(() => arrowsVisible(page)).toBe(true);
      await page.locator('.planner-board-scroll').first().evaluate((el) => el.scrollTo(0, 0));

      const lane = page.locator(`[data-swimlane="${DEMO_DEV_DANA}"]`);
      const cardBox = await plannedCard(page, 'DEMO-104').boundingBox();
      const laneBox = await lane.boundingBox();
      if (!cardBox || !laneBox) throw new Error('нет карточки или строки');
      const pitch = Number(await lane.getAttribute('data-swimlane-layer-pitch'));
      const rowTop = laneBox.y + (Number(await lane.getAttribute('data-swimlane-layer-origin')) + pitch - lift) * zoom;
      const grab = { x: cardBox.width * 0.6, y: cardBox.height / 2 };
      await page.mouse.move(cardBox.x + grab.x, cardBox.y + grab.y);
      await page.mouse.down();
      await page.mouse.move(cardBox.x + grab.x + 8, cardBox.y + grab.y + 4, { steps: 2 });
      await page.mouse.move(cardBox.x + grab.x, rowTop + grab.y, { steps: 15 });
      await page.mouse.up();

      await expect.poll(() => cardPlacement(page, 'DEMO-104')).toEqual({ lane: DEMO_DEV_DANA, length: 3, start: 0 });
      await expect.poll(() => cardRow(page, 'DEMO-104', zoom)).toBe(1);
    });
  }
});
