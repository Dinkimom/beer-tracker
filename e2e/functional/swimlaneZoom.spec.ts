import type { Page } from '@playwright/test';

import { DEMO_DEV_DANA } from '@/lib/demo/demoIds';

import { en, expect, openDemoPlanner, test } from '../fixtures';
import { cardPlacement, dragCardToCell, plannedCard } from '../swimlane';

/** Масштаб свимлейна колесом с Ctrl (TC-182). Раскладка фикстуры — как в swimlaneDnd.spec.ts. */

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

async function cardWidth(page: Page, key: string): Promise<number> {
  const box = await plannedCard(page, key).boundingBox();
  if (!box) throw new Error(`нет карточки ${key}`);
  return box.width;
}

test('TC-182: Ctrl + колесо плавно меняет масштаб доски, «Сбросить» возвращает 100%', async ({ page }) => {
  await openDemoPlanner(page);
  const fullWidth = await cardWidth(page, 'DEMO-104');
  await expect(zoomPill(page)).toHaveCount(0);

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
  });

  await test.step('перенос в уменьшенном масштабе кладёт карточку в ячейку под курсором', async () => {
    await dragCardToCell(page, plannedCard(page, 'DEMO-104'), DEMO_DEV_DANA, 6);
    await expect.poll(() => cardPlacement(page, 'DEMO-104')).toEqual({ lane: DEMO_DEV_DANA, length: 3, start: 6 });
  });

  await test.step('«Сбросить» — снова 100%', async () => {
    await zoomPill(page).getByRole('button', { name: zoomLabel.reset }).click();
    await expect(zoomPill(page)).toHaveCount(0);
    await expect.poll(() => cardWidth(page, 'DEMO-104')).toBeCloseTo(fullWidth, 0);
    await expect.poll(() => headerVsGridDayEdge(page)).toBeLessThan(1);
  });
});
