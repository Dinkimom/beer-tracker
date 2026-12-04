import type { Page } from '@playwright/test';

import { expect, openDemoPlanner, test } from '../fixtures';

/**
 * Скорость масштаба на большой доске (`?fixture=load`: 30 человек, ~250 карточек, ~200 связей) в Chromium
 * и WebKit (TC-187). Только по запросу и в один поток: `pnpm e2e:perf`.
 *
 * Пороги — с запасом на медленный раннер, но ниже того, что было до починки: в WebKit на Mac кадр жеста шёл
 * ~330 мс, а конец жеста занимал поток на 7 с (ResizeObserver каждой карточки пересчитывал название на долях пикселя).
 */
test.skip(!process.env.E2E_PERF, 'замеры скорости — только по запросу: pnpm e2e:perf');

interface Budget {
  /** Медиана кадра, пока крутят колесо, мс. */
  gestureFrame: number;
  /** Сколько поток занят после того, как масштаб поставлен в раскладку, до первой свободной задачи после кадра, мс. */
  settle: number;
}

/**
 * Mac — локальный прогон, Linux — образ Playwright (CI, `docker.sh`): там WebKit рисует программно и медленнее
 * Safari в разы (в контейнере на Mac — кадр ~130 мс, конец жеста ~1,7 с против ~60 мс и ~0,3 с на Mac).
 */
const BUDGETS: Record<'linux' | 'mac', Record<string, Budget>> = {
  linux: {
    chromium: { gestureFrame: 70, settle: 1200 },
    webkit: { gestureFrame: 350, settle: 5000 },
  },
  mac: {
    chromium: { gestureFrame: 50, settle: 800 },
    webkit: { gestureFrame: 150, settle: 1500 },
  },
};

interface ZoomRun {
  gestureFrame: number;
  settle: number;
}

/** Жест из `steps` шагов колеса, по шагу на кадр, и замер его конца. */
function zoomGesture(page: Page, deltaY: number, steps: number): Promise<ZoomRun> {
  return page.evaluate(
    async ({ deltaY: delta, steps: count }) => {
      const frame = document.querySelector<HTMLElement>('.planner-board-frame')!;
      const scroller = frame.querySelector('.planner-board-scroll')!;
      const nextFrame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));
      let committedAt = 0;
      scroller.addEventListener('planner-zoom-change', () => { committedAt = performance.now(); }, { once: true });
      const frames: number[] = [];
      let last = await nextFrame();
      for (let step = 0; step < count; step++) {
        frame.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, clientX: 900, clientY: 600, ctrlKey: true, deltaY: delta }));
        const now = await nextFrame();
        // Первый кадр — начало жеста (снимок раскладки, слой для растяжения): в медиану не идёт.
        if (step > 0) frames.push(now - last);
        last = now;
      }
      for (let waited = 0; committedAt === 0 && waited < 100; waited++) await nextFrame();
      if (committedAt === 0) throw new Error('масштаб не поставился в раскладку');
      // Поток свободен: задача после ближайшего кадра (в нём — перерисовка стрелок и наблюдатели размера).
      await nextFrame();
      await new Promise((resolve) => setTimeout(resolve, 0));
      const settle = performance.now() - committedAt;
      frames.sort((a, b) => a - b);
      return { gestureFrame: frames[Math.floor(frames.length / 2)], settle };
    },
    { deltaY, steps }
  );
}

test('TC-187: масштаб большой доски — жест без рывков, конец жеста не держит поток', async ({ browserName, page }) => {
  const budget = BUDGETS[process.platform === 'darwin' ? 'mac' : 'linux'][browserName];
  await openDemoPlanner(page);
  await expect(page.locator('[data-swimlane]')).toHaveCount(36);

  for (const [label, deltaY] of [['уменьшить до 50%', 40], ['вернуть', -40]] as const) {
    await test.step(label, async () => {
      const run = await zoomGesture(page, deltaY, 20);
      test.info().annotations.push({
        description: `кадр жеста ${Math.round(run.gestureFrame)} мс, конец жеста ${Math.round(run.settle)} мс`,
        type: `${browserName}: ${label}`,
      });
      expect(run.gestureFrame, 'медиана кадра жеста, мс').toBeLessThan(budget.gestureFrame);
      expect(run.settle, 'конец жеста держит поток, мс').toBeLessThan(budget.settle);
    });
  }
});
