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
