import type { Locator, Page } from '@playwright/test';

import { STORAGE_KEYS } from '@/hooks/localStorage/storageKeys';

import { en, expect, openDemoPlanner, test } from '../fixtures';

/**
 * Предложение агента на доске спринта (`/demo/planner?agent=draft`): перенос DEMO-108, DEMO-201 из
 * бэклога, снятие DEMO-112, перенос DEMO-106 в другой спринт и заметка. Цель лежит в сайдбаре — он
 * закрыт, чтобы на доске считались только её правки.
 */
test.use({ storage: { [STORAGE_KEYS.SIDEBAR_OPEN]: false } });

const planPatch = en.sprintPlanner.swimlane.planPatch;

/** Тулбары ✓/✗ правок на доске — по одному на правку, скрытые остаются в разметке. */
function itemToolbars(page: Page): Locator {
  return page.getByRole('group').filter({ has: page.getByRole('button', { name: en.comments.agentApproveAria }) });
}

async function expectShownToolbars(page: Page, count: number): Promise<void> {
  await expect
    .poll(() =>
      itemToolbars(page).evaluateAll(
        (nodes) => nodes.filter((node) => getComputedStyle(node).opacity === '1').length
      )
    )
    .toBe(count);
}

test('TC-192: тулбар ✓/✗ виден у одной правки агента — под курсором или выбранной на плашке', async ({ page }) => {
  await openDemoPlanner(page, { agent: 'draft' });
  const navigator = page.getByRole('group', { name: en.agentSession.pendingCounterAria });
  const moved = page.locator('[id="plan-patch-preview-DEMO-108"]');
  const movedToolbar = moved.getByRole('group', { name: planPatch.schedule });

  await test.step('пока курсор не на правке, тулбаров на доске не видно', async () => {
    await expect(navigator).toContainText('1 / 6');
    await expect(itemToolbars(page)).toHaveCount(5);
    await expectShownToolbars(page, 0);
  });

  await test.step('наведение на правку показывает её тулбар, и до кнопок можно дойти', async () => {
    await moved.hover();
    await expect(movedToolbar).toHaveCSS('opacity', '1');
    await expectShownToolbars(page, 1);
    await movedToolbar.getByRole('button', { name: en.comments.agentRejectAria }).hover();
    await expect(movedToolbar).toHaveCSS('opacity', '1');
    await navigator.hover();
    await expectShownToolbars(page, 0);
  });

  await test.step('«›» выбирает правку: её тулбар остаётся, пока не выбрана другая', async () => {
    await navigator.getByRole('button', { name: en.agentSession.pendingNext }).click();
    await expect(navigator).toContainText('1 / 6');
    await expectShownToolbars(page, 1);
    await navigator.getByRole('button', { name: en.agentSession.pendingNext }).click();
    await expect(navigator).toContainText('2 / 6');
    await expectShownToolbars(page, 1);
  });

  await test.step('решили выбранную — выбор переходит к следующей', async () => {
    const selected = page.locator('[data-agent-pending-focus]');
    await selected.getByRole('button', { name: en.comments.agentRejectAria }).click();
    await expect(navigator).toContainText('2 / 5');
    await expect(itemToolbars(page)).toHaveCount(4);
    await expect(selected).toHaveCount(1);
    await expectShownToolbars(page, 1);
  });
});

test('TC-193: вид правки агента написан на карточке, снятие зачёркнуто', async ({ page }) => {
  await openDemoPlanner(page, { agent: 'draft' });
  const chips = (id: string) => page.locator(`[id="${id}"]`).getByRole('img', { name: /^Agent change:/ });

  await test.step('перенос — от кого пришла карточка, новая — из бэклога', async () => {
    await expect(chips('plan-patch-preview-DEMO-108')).toHaveAccessibleName(/^Agent change: from \S+/);
    await expect(chips('plan-patch-preview-DEMO-201')).toHaveAccessibleName('Agent change: from backlog');
  });

  await test.step('снятие подписано и зачёркнуто, перенос в спринт — с именем спринта', async () => {
    await expect(chips('task-DEMO-112')).toHaveAccessibleName('Agent change: drop');
    await expect(page.locator('[id="task-DEMO-112"] [data-task-card-title]').first()).toHaveCSS(
      'text-decoration-line',
      'line-through'
    );
    await expect(chips('task-DEMO-106')).toHaveAccessibleName(/^Agent change: → Sprint \d+/);
  });
});

test('TC-194: «Принять всё» и «Отклонить всё» спрашивают подтверждение со сводкой', async ({ page }) => {
  await openDemoPlanner(page, { agent: 'draft' });
  const navigator = page.getByRole('group', { name: en.agentSession.pendingCounterAria });
  const dialog = page.getByRole('dialog');

  await test.step('«Отклонить всё» — вопрос; «Отмена» оставляет предложение', async () => {
    await page.getByRole('button', { name: en.comments.agentRejectAll }).click();
    await expect(dialog.getByRole('heading', { name: en.comments.agentRejectAllTitle })).toBeVisible();
    await dialog.getByRole('button', { name: en.common.cancel }).click();
    await expect(dialog).toBeHidden();
    await expect(navigator).toContainText('1 / 6');
  });

  await test.step('«Принять всё» показывает сводку и после согласия принимает все правки', async () => {
    await page.getByRole('button', { name: en.comments.agentApproveAll }).click();
    await expect(dialog.getByRole('heading', { name: en.comments.agentApproveAllTitle })).toBeVisible();
    await expect(dialog).toContainText('Changes: 6 (cards: 4, notes: 1, goals: 1).');
    await expect(dialog).toContainText(en.comments.agentApproveAllTracker);
    await dialog.getByRole('button', { name: en.comments.agentApproveAll }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Agent changes approved: 6' })).toBeVisible();
    await expect(navigator).toBeHidden();
  });
});

test('TC-195: «›» ставит правку в фокус — остальное приглушено, обход по людям сверху вниз', async ({ page }) => {
  await openDemoPlanner(page, { agent: 'dense' });
  const navigator = page.getByRole('group', { name: en.agentSession.pendingCounterAria });
  const next = navigator.getByRole('button', { name: en.agentSession.pendingNext });
  /** Строка свимлейна и id карточки выбранной правки. */
  const selected = () =>
    page.locator('[data-agent-pending-focus]').evaluate((node) => {
      const lanes = [...document.querySelectorAll('[data-swimlane]')];
      const lane = node.closest('[data-swimlane]');
      const host = node.closest('[data-agent-pending-host]');
      // offsetLeft — место в строке; от прокрутки к правке не зависит.
      return { id: host?.id ?? '', lane: lane ? lanes.indexOf(lane) : -1, left: host instanceof HTMLElement ? host.offsetLeft : 0 };
    });
  const layerOpacity = (id: string) =>
    page.locator(`[id="${id}"] > .task-bar-opacity-layer`).evaluate((node) => getComputedStyle(node).opacity);

  await test.step('правка в фокусе яркая, остальные карточки приглушены', async () => {
    await next.click();
    const first = await selected();
    // У призрака своя бледность (0.65) — главное, что он не приглушён, как всё вокруг.
    await expect.poll(() => layerOpacity(first.id)).not.toBe('0.3');
    await expect.poll(() => layerOpacity('task-DEMO-101')).toBe('0.3');
  });

  await test.step('обход идёт по строкам сверху вниз, в строке — слева направо', async () => {
    let previous = await selected();
    for (let step = 0; step < 12; step++) {
      await next.click();
      await expect.poll(async () => (await selected()).id).not.toBe(previous.id);
      const current = await selected();
      if (current.lane === previous.lane) expect(current.left).toBeGreaterThanOrEqual(previous.left);
      else expect(current.lane).toBeGreaterThan(previous.lane);
      previous = current;
    }
  });
});
