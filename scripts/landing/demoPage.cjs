// Общая обвязка съёмки посадочной: страница демо на английском, без сайдбара, онбординга и сезонных украшений.

/* global window -- Node-скрипт; window — внутри addInitScript в браузере */

/** «Сейчас» фикстур демо (как DEMO_NOW в e2e/fixtures.ts): дата съёмки не влияет на кадр. */
const DEMO_NOW = Date.parse('2026-10-16T12:00:00+03:00');

/**
 * Часы браузера стартуют с DEMO_NOW и идут дальше: роадмэп открывается на квартале фикстур, а новогодней темы
 * (гирлянда, снег, ёлка и её кнопка в шапке) нет, даже если снимать в декабре.
 */
function shiftClock(startAt) {
  const RealDate = window.Date;
  const offset = startAt - RealDate.now();
  window.Date = class extends RealDate {
    constructor(...args) {
      super(...(args.length ? args : [RealDate.now() + offset]));
    }

    static now() {
      return RealDate.now() + offset;
    }
  };
}

async function prepareDemoContext(context, theme, storage = {}) {
  await context.addInitScript(shiftClock, DEMO_NOW);
  await context.addInitScript(
    (entries) => {
      for (const [key, value] of Object.entries(entries)) {
        window.localStorage.setItem(key, JSON.stringify(value));
      }
    },
    {
      'beer-tracker-language': 'en',
      'beer-tracker-theme': theme,
      'beer-tracker-christmas-theme': false,
      'beer-tracker-sidebar-open': false,
      'beer-tracker-planner-onboarding': { tourCompleted: true },
      ...storage,
    }
  );
}

module.exports = { prepareDemoContext };
