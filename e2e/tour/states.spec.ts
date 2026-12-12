import type { Locator, Page } from '@playwright/test';

import fs from 'node:fs';
import path from 'node:path';

import { collectFindings } from '../audit/detectors';
import {
  type DemoFixture,
  expect,
  type Language,
  openDemoPlanner,
  openSprintTab,
  test,
  type Theme,
  uiOf,
} from '../fixtures';
import { plannedCard } from '../swimlane';

/**
 * Тур состояний для агентского аудита интерфейса (скилл ui-audit): доводит демо до состояний, которые не видны
 * на экранах по умолчанию (меню, окна, композеры, пустые результаты, узкое окно), и в каждом снимает кадр и
 * находки детекторов. Не проверка — материал для разбора глазами; в CI не идёт (`E2E_TOUR=1`, `pnpm e2e:tour`).
 *
 * Выход: e2e/.results/tour/<язык>[-stress]-<тема>/<состояние>.png и .findings.json. Язык — `E2E_LANG` (en по
 * умолчанию, `E2E_LANG=ru`), данные — `E2E_FIXTURE=stress` (длинные названия, много людей, нет оценок).
 * Непереведённые строки ловит детектор `i18n:untranslated`.
 * Новое состояние — запись в STATES: как дойти и что должно открыться.
 */
test.skip(!process.env.E2E_TOUR, 'тур — только по запросу: pnpm e2e:tour');
test.use({ frozenClock: true });
test.setTimeout(90_000);

interface TourState {
  /** Состояние держится наведением (подсказка, паспорт): курсор перед кадром не уводить. */
  hover?: boolean;
  name: string;
  /** Ширина окна, если не стандартная (1680). */
  width?: number;
  /** Довести до состояния; вернуть элемент, который должен быть виден, когда состояние открылось. */
  reach(page: Page): Locator | Promise<Locator>;
}

const nav = (page: Page) => page.getByRole('navigation', { name: uiOf(page).header.accessibility.sprintTabsNavigation });
/** Кнопка вне шапки: у сайдбара и шапки есть одноимённые («Metrics»). */
const sidebarButton = (page: Page, name: RegExp) => page.locator('button:not(nav *)').filter({ hasText: name });

/** Включить слой «Таймлайн факта» в меню «Слои» свимлейна. */
async function showFactTimeline(page: Page): Promise<void> {
  const toolbar = uiOf(page).sprintPlanner.swimlane.placementToolbar;
  await page.getByRole('button', { name: toolbar.layers }).first().click();
  await page.getByText(toolbar.layerFactTimeline, { exact: true }).first().click();
  await page.keyboard.press('Escape');
}

type RetroBackgroundName = keyof ReturnType<typeof uiOf>['retro']['background']['names'];

/** Открыть ретро и поставить доске фон; панель выбора закрыта, картинка фона догружена. */
async function openRetroWithBackground(page: Page, background: RetroBackgroundName): Promise<Locator> {
  const ui = uiOf(page).retro;
  await openSprintTab(page, 'retro');
  await page.getByRole('button', { name: ui.background.title }).click();
  await page.getByRole('radio', { name: ui.background.names[background] }).click();
  await page.keyboard.press('Escape');
  await page.waitForLoadState('networkidle');
  return page.getByRole('region', { name: ui.boardAria });
}

const STATES: TourState[] = [
  { name: 'board', reach: (page) => page.getByRole('button', { name: uiOf(page).sprintPlanner.controls.viewByAssignees }) },
  {
    name: 'board-narrow',
    reach: (page) => page.getByRole('button', { name: uiOf(page).sprintPlanner.controls.viewByAssignees }),
    width: 1280,
  },
  {
    // Слой «Таймлайн факта»: полоски фаз под карточками плана.
    name: 'board-fact-timeline',
    reach: async (page) => {
      await showFactTimeline(page);
      return page.getByTestId('swimlane-fact-phase').first();
    },
  },
  {
    name: 'board-fact-timeline-narrow',
    reach: async (page) => {
      await showFactTimeline(page);
      return page.getByTestId('swimlane-fact-phase').first();
    },
    width: 1280,
  },
  {
    // Подсказка фазы закреплена кликом: переходы статуса, переоценки, комментарии.
    name: 'board-fact-timeline-tooltip',
    reach: async (page) => {
      await showFactTimeline(page);
      await page.getByTestId('swimlane-fact-phase').first().click();
      return page.locator('[data-radix-popper-content-wrapper]');
    },
  },
  {
    // Наведение на полоску: её задача яркая (полоски и карточка), остальные приглушены, открыта подсказка фазы.
    hover: true,
    name: 'board-fact-timeline-hover',
    reach: async (page) => {
      await showFactTimeline(page);
      await page.getByTestId('swimlane-fact-phase').nth(1).hover();
      return page.locator('[data-radix-popper-content-wrapper]');
    },
  },
  {
    name: 'board-context-menu',
    reach: async (page) => {
      await plannedCard(page, 'DEMO-107').click({ button: 'right' });
      return page.getByRole('button', { name: uiOf(page).sprintPlanner.contextMenu.taskInfo });
    },
  },
  {
    name: 'board-task-info',
    reach: async (page) => {
      await plannedCard(page, 'DEMO-107').click({ button: 'right' });
      await page.getByRole('button', { name: uiOf(page).sprintPlanner.contextMenu.taskInfo }).click();
      return page.getByRole('complementary', { name: uiOf(page).sprintPlanner.taskInfo.title });
    },
  },
  {
    // Низ панели задачи: чеклист, связанные задачи, активность.
    name: 'board-task-info-activity',
    reach: async (page) => {
      await plannedCard(page, 'DEMO-107').dblclick();
      const panel = page.getByRole('complementary', { name: uiOf(page).sprintPlanner.taskInfo.title });
      const composer = panel.getByPlaceholder(uiOf(page).sprintPlanner.taskInfo.commentPlaceholder);
      await composer.scrollIntoViewIfNeeded();
      await panel.locator('[data-task-info-activity]').last().scrollIntoViewIfNeeded();
      return composer;
    },
  },
  {
    // Комментарий набран: поле выросло, появились «Отправить» и «Отмена».
    name: 'board-task-info-comment',
    reach: async (page) => {
      await plannedCard(page, 'DEMO-107').dblclick();
      const panel = page.getByRole('complementary', { name: uiOf(page).sprintPlanner.taskInfo.title });
      await panel.getByPlaceholder(uiOf(page).sprintPlanner.taskInfo.commentPlaceholder).fill('Checked on iOS 18, works.');
      await panel.locator('[data-task-info-activity]').last().scrollIntoViewIfNeeded();
      return panel.getByRole('button', { exact: true, name: uiOf(page).sprintPlanner.taskInfo.commentSend });
    },
  },
  {
    // Задача без данных: прочерки в сведениях, пустая активность.
    name: 'board-task-info-empty',
    reach: async (page) => {
      await plannedCard(page, 'DEMO-109').dblclick();
      return page.getByRole('complementary', { name: uiOf(page).sprintPlanner.taskInfo.title });
    },
  },
  {
    name: 'board-search-empty',
    reach: async (page) => {
      await page.getByPlaceholder(uiOf(page).sprintPlanner.controls.searchPlaceholder).fill('zzz-no-such-task');
      return page.getByPlaceholder(uiOf(page).sprintPlanner.controls.searchPlaceholder);
    },
  },
  {
    name: 'board-sprint-select',
    reach: async (page) => {
      await page.getByRole('button', { name: /13\.10 - 24\.10/ }).first().click();
      return page.getByRole('dialog').first();
    },
  },
  {
    name: 'board-mode-select',
    reach: async (page) => {
      await page.getByRole('button', { name: uiOf(page).sprintPlanner.controls.viewByAssignees }).click();
      return page.getByRole('dialog').getByRole('option', { name: uiOf(page).sprintPlanner.controls.viewKanban });
    },
  },
  {
    name: 'board-kanban',
    reach: async (page) => {
      await page.getByRole('button', { name: uiOf(page).sprintPlanner.controls.viewByAssignees }).click();
      await page.getByRole('dialog').getByRole('option', { exact: true, name: uiOf(page).sprintPlanner.controls.viewKanban }).click();
      return page.getByRole('heading', { exact: true, level: 3, name: 'In progress' });
    },
  },
  {
    name: 'board-features',
    reach: async (page) => {
      await page.getByRole('button', { name: uiOf(page).sprintPlanner.controls.viewByAssignees }).click();
      await page.getByRole('dialog').getByRole('option', { exact: true, name: uiOf(page).sprintPlanner.controls.viewByFeatures }).click();
      await expect(page.getByRole('button', { exact: true, expanded: false, name: uiOf(page).sprintPlanner.controls.viewByFeatures })).toBeVisible();
      // Режим готов, когда отрисованы строки фич, а не только переключатель.
      return page.locator('[data-swimlane]').first();
    },
  },
  {
    name: 'board-sidebar-filters',
    reach: async (page) => {
      await page.getByRole('button', { name: uiOf(page).sidebar.tasksTab.filtersExpandAria }).click();
      return page.getByRole('button', { name: uiOf(page).sidebar.tasksTab.filtersCollapseAria });
    },
  },
  {
    name: 'board-sidebar-sprint',
    reach: async (page) => {
      await sidebarButton(page, new RegExp(`^${uiOf(page).sidebar.tabs.goals}\\s*\\d+/\\d+$`)).click();
      return page.getByRole('heading', { name: uiOf(page).sidebar.goalsTab.deliveryGoalsHeading });
    },
  },
  {
    name: 'board-sidebar-metrics',
    reach: async (page) => {
      await sidebarButton(page, new RegExp(`^${uiOf(page).sidebar.tabs.metrics}$`)).click();
      return sidebarButton(page, new RegExp(`^${uiOf(page).sidebar.tabs.metrics}$`));
    },
  },
  {
    name: 'board-sidebar-history',
    reach: async (page) => {
      await page.getByRole('button', { exact: true, name: uiOf(page).sidebar.tabs.history }).click();
      return page.getByTestId('sprint-history-event').first();
    },
  },
  {
    name: 'board-sidebar-history-agent',
    reach: async (page) => {
      await page.getByRole('button', { exact: true, name: uiOf(page).sidebar.tabs.history }).click();
      await page.getByRole('tab', { exact: true, name: uiOf(page).sidebar.history.filters.agent }).click();
      return page.getByTestId('sprint-history-event').first();
    },
  },
  {
    name: 'board-sidebar-history-end',
    reach: async (page) => {
      await page.getByRole('button', { exact: true, name: uiOf(page).sidebar.tabs.history }).click();
      const last = page.getByTestId('sprint-history-event').last();
      await last.scrollIntoViewIfNeeded();
      return last;
    },
  },
  {
    name: 'board-sidebar-history-passport',
    hover: true,
    reach: async (page) => {
      await page.getByRole('button', { exact: true, name: uiOf(page).sidebar.tabs.history }).click();
      await page.getByTestId('sprint-history-event').filter({ hasText: 'DEMO-109' }).getByTestId('sprint-history-issue').hover();
      return page.getByTestId('task-passport').first();
    },
  },
  {
    name: 'board-sidebar-history-passport-removed',
    hover: true,
    reach: async (page) => {
      await page.getByRole('button', { exact: true, name: uiOf(page).sidebar.tabs.history }).click();
      await page.getByTestId('sprint-history-event').filter({ hasText: 'DEMO-204' }).getByTestId('sprint-history-issue').hover();
      return page.getByTestId('task-passport').first();
    },
  },
  {
    name: 'settings',
    reach: async (page) => {
      await page.getByRole('button', { exact: true, name: uiOf(page).header.actions.settings }).click();
      return page.getByRole('dialog').first();
    },
  },
  {
    name: 'backlog',
    reach: async (page) => {
      await openSprintTab(page, 'backlog');
      return page.getByRole('textbox', { name: uiOf(page).backlog.filters.searchAria });
    },
  },
  {
    name: 'backlog-search-empty',
    reach: async (page) => {
      await openSprintTab(page, 'backlog');
      await page.getByRole('textbox', { name: uiOf(page).backlog.filters.searchAria }).fill('zzz-no-such-task');
      return page.getByRole('textbox', { name: uiOf(page).backlog.filters.searchAria });
    },
  },
  {
    name: 'roadmap',
    reach: async (page) => {
      await openSprintTab(page, 'quarter');
      return nav(page);
    },
  },
  {
    name: 'burndown',
    reach: async (page) => {
      await openSprintTab(page, 'burndown');
      return nav(page);
    },
  },
  {
    name: 'retro',
    reach: async (page) => {
      await openSprintTab(page, 'retro');
      return page.getByRole('region', { name: uiOf(page).retro.boardAria });
    },
  },
  {
    name: 'retro-composer',
    reach: async (page) => {
      await openSprintTab(page, 'retro');
      const column = page.getByRole('region', { name: uiOf(page).retro.presets.glad });
      await column.getByRole('button', { name: uiOf(page).retro.addCard }).click();
      return column.getByRole('textbox', { name: uiOf(page).retro.addCard });
    },
  },
  {
    name: 'retro-comments',
    reach: async (page) => {
      await openSprintTab(page, 'retro');
      // У карточки с комментариями кнопка подписана числом («Comments, 1»), у пустой — «Add a comment».
      const ui = uiOf(page);
      const comments = new RegExp(`^${ui.retro.commentsAria.replace('{count}', '\\d+')}$`);
      await page.getByRole('region', { name: ui.retro.presets.discuss }).getByRole('button', { name: comments }).click();
      return page.getByRole('region', { name: uiOf(page).retro.boardAria });
    },
  },
  {
    name: 'retro-column-menu',
    reach: async (page) => {
      await openSprintTab(page, 'retro');
      await page.getByRole('region', { name: uiOf(page).retro.presets.glad }).getByRole('button', { name: uiOf(page).retro.listMenu }).click();
      return page.getByRole('region', { name: uiOf(page).retro.presets.glad });
    },
  },
  {
    name: 'retro-background-menu',
    reach: async (page) => {
      await openRetroWithBackground(page, 'lake');
      await page.getByRole('button', { name: uiOf(page).retro.background.title }).click();
      return page.getByRole('radiogroup', { name: uiOf(page).retro.background.title });
    },
  },
  { name: 'retro-background-color', reach: (page) => openRetroWithBackground(page, 'amber') },
  { name: 'retro-background-gradient', reach: (page) => openRetroWithBackground(page, 'sunset') },
  { name: 'retro-background-photo', reach: (page) => openRetroWithBackground(page, 'lake') },
  { name: 'retro-background-photo-night', reach: (page) => openRetroWithBackground(page, 'night') },
  {
    name: 'retro-background-photo-fog-comments',
    reach: async (page) => {
      const board = await openRetroWithBackground(page, 'fog');
      const ui = uiOf(page);
      const comments = new RegExp(`^${ui.retro.commentsAria.replace('{count}', '\\d+')}$`);
      await page.getByRole('region', { name: ui.retro.presets.discuss }).getByRole('button', { name: comments }).click();
      await page.getByRole('region', { name: ui.retro.presets.glad }).getByRole('button', { name: ui.retro.addCard }).click();
      return board;
    },
  },
  {
    name: 'retro-background-photo-narrow',
    reach: (page) => openRetroWithBackground(page, 'peaks'),
    width: 1280,
  },
  {
    name: 'metrics',
    reach: async (page) => {
      await openSprintTab(page, 'metrics');
      return nav(page);
    },
  },
];

/**
 * Кадр — только в покое: курсор в угол (без следов наведения), конечные анимации и переходы доиграли.
 * Без этого меню снималось посреди fade-in (полупрозрачным), шеврон — на полпути, панели — не на месте,
 * и разбор принимал артефакт съёмки за проблему продукта. Бесконечные анимации (спиннеры) не ждём.
 */
async function settle(page: Page, keepPointer = false): Promise<void> {
  if (!keepPointer) await page.mouse.move(0, 0);
  await page.evaluate(async () => {
    const finite = document
      .getAnimations()
      .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity);
    const done = Promise.all(finite.map((animation) => animation.finished.catch(() => undefined)));
    await Promise.race([done, new Promise((resolve) => setTimeout(resolve, 3000))]);
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
}

const THEMES: Theme[] = ['light', 'dark'];
const ONLY = process.env.E2E_TOUR_ONLY?.split(',');
const LANGUAGE: Language = process.env.E2E_LANG === 'ru' ? 'ru' : 'en';
const FIXTURE: DemoFixture = process.env.E2E_FIXTURE === 'stress' ? 'stress' : 'default';
const VARIANT = FIXTURE === 'stress' ? `${LANGUAGE}-stress` : LANGUAGE;

for (const theme of THEMES) {
  test.describe(`${VARIANT}-${theme}`, () => {
    test.use({ demoFixture: FIXTURE, language: LANGUAGE, theme });

    for (const state of STATES.filter((s) => !ONLY || ONLY.includes(s.name))) {
      test(state.name, async ({ language, page }) => {
        if (state.width) await page.setViewportSize({ height: 900, width: state.width });
        await openDemoPlanner(page);
        await expect(await state.reach(page)).toBeVisible();
        await page.waitForLoadState('networkidle');
        await settle(page, state.hover);

        const dir = path.join('e2e/.results/tour', `${VARIANT}-${theme}`);
        fs.mkdirSync(dir, { recursive: true });
        await page.screenshot({ path: path.join(dir, `${state.name}.png`) });
        // Перекрытия в туре не пишем: в состояниях с меню, окном или панелью всё под ними перекрыто по замыслу,
        // а экраны без оверлеев проверяет аудит (e2e/audit).
        const findings = (await collectFindings(page, language)).filter((finding) => finding.rule !== 'covered');
        fs.writeFileSync(path.join(dir, `${state.name}.findings.json`), `${JSON.stringify(findings, null, 2)}\n`);
      });
    }
  });
}
