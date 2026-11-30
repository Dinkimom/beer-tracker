/** Centralised Tailwind class tokens for the admin panel UI.
 *
 * Elevation (same gray scale as the planner):
 *   холст `ds-canvas` → одна панель страницы (белая / `ds-surface-header`), как рамка доски в планере →
 *   блоки внутри панели — рамкой без своей заливки → поля `white` + `border-gray-200` / `gray-700`
 */

/** Страница: заголовок (`AdminPageHeader`) и разделы друг под другом; отступы — у заголовка и разделов. */
export const pageStack = 'flex flex-col';

/** Список в рамке внутри панели страницы: строки на всю ширину колонки. */
export const adminListBox = 'mt-5 overflow-hidden rounded-xl border border-gray-200 dark:border-gray-700';

/**
 * Раздел страницы без своей рамки и заливки: фон у панели один, разделы разделяет линия.
 * Новый код берёт `AdminSection`; токены — для разделов со своей разметкой заголовка.
 */
export const cardShell = 'border-b border-gray-200 py-5 last:border-b-0 dark:border-gray-700';
export const cardHeader = 'mb-3';
export const cardBody = '';

/** Форма страницы держит читаемую ширину: поля не растягиваются на всю панель. */
export const adminFormWidth = 'max-w-2xl';

/** Пустое состояние внутри рамки списка. */
export const adminListEmpty = 'px-4 py-6';

/** Список в карточке: без второй рамки, строки на всю ширину. */
export const adminListShell = 'divide-y divide-gray-100 dark:divide-gray-700';

/** Строка списка: тот же фон, что у карточки; отступ совпадает с шапкой. */
export const adminListRow =
  'px-4 py-2 transition-colors hover:bg-gray-50 dark:hover:bg-white/[0.04]';

/** Таблица команд: команда | очередь | доска | включена и действия. */
export const adminTeamsGrid =
  'grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1.4fr)_8rem_minmax(0,1fr)_7.5rem] md:items-center md:gap-x-4';

/** Таблица пользователей: пользователь | команды | роль в системе | действия. */
export const adminMembersGrid =
  'grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)_9.75rem_4.25rem] md:items-center md:gap-x-4';

/** Шапка таблицы внутри рамки списка: подписи колонок над строками. */
export const adminTableHeader =
  'hidden border-b border-gray-200 bg-gray-50 px-4 py-2 text-xs font-medium text-gray-500 md:grid dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-400';

/**
 * Табличная сетка состава команды: сотрудник | роль в команде | удалить.
 */
export const adminTeamRosterGrid =
  'grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_2rem] sm:gap-x-4 sm:gap-y-0 sm:items-center';

/** Заголовок над списком состава (те же колонки, что у adminTeamRosterGrid). */
export const adminTeamRosterTableHeader =
  'hidden border-b border-gray-200 bg-gray-50 px-4 py-2 text-xs font-medium text-gray-500 dark:border-gray-700 dark:bg-white/[0.03] dark:text-gray-400 sm:grid sm:grid-cols-[minmax(0,1fr)_12rem_2rem] sm:gap-x-4 sm:items-center';

export const hPage = 'text-xl font-semibold tracking-tight text-gray-900 dark:text-gray-50';
export const hCard = 'text-sm font-semibold text-gray-900 dark:text-gray-100';
/** Вторичный текст (описания, подсказки); в тёмной теме чуть выше контраст для чтения. */
export const muted = 'text-sm leading-relaxed text-gray-500 dark:text-gray-400';
export const label = 'mb-1.5 block text-xs font-medium text-gray-500 dark:text-gray-400';

/** Чекбокс в формах админки: без классов в тёмной теме контроль почти не виден. */
export const adminFormCheckbox =
  'h-4 w-4 shrink-0 cursor-pointer rounded border-2 border-gray-300 bg-white accent-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 dark:border-gray-500 dark:bg-gray-700 dark:accent-blue-400 dark:focus:ring-blue-400 dark:focus:ring-offset-gray-800';

/** Радио следует теме приложения, а не color-scheme системы. */
export const adminFormRadio =
  'h-4 w-4 shrink-0 cursor-pointer accent-blue-600 scheme-light dark:accent-blue-400 dark:scheme-dark';

export const tabList =
  'inline-flex flex-wrap gap-1 self-start rounded-xl bg-gray-100/90 p-1 dark:bg-gray-900/50';
export const tabBtnBase =
  'cursor-pointer rounded-lg border-0 px-3 py-1.5 text-sm font-medium transition-all duration-200 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-0';
export const tabBtnIdle =
  'text-gray-600 hover:bg-white/70 hover:text-gray-900 active:bg-white dark:text-gray-400 dark:hover:bg-gray-700/60 dark:hover:text-gray-100 dark:active:bg-gray-600';
export const tabBtnActive =
  'bg-white text-gray-900 shadow-sm hover:bg-gray-50 active:bg-gray-100 dark:bg-gray-700 dark:text-white dark:shadow-none dark:hover:bg-gray-600 dark:active:bg-gray-500';

/**
 * Вкладки второго уровня — внутри вкладки-сегмента (`tabList`): подчёркнутые, чтобы не выглядеть
 * вторым рядом тех же сегментов.
 */
export const subTabList = 'flex flex-wrap gap-5 border-b border-gray-200 dark:border-gray-700';
export const subTabBtnBase =
  '-mb-px cursor-pointer border-b-2 px-0.5 pb-2 pt-1 text-sm font-medium transition-colors';
export const subTabBtnIdle =
  'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-900 active:text-gray-950 dark:text-gray-400 dark:hover:border-gray-600 dark:hover:text-gray-100 dark:active:text-white';
export const subTabBtnActive =
  'border-blue-600 text-gray-900 hover:text-gray-950 active:text-black dark:border-blue-400 dark:text-white';

/** Статусный бейдж-пилюля. Пример: <span className={badgeSuccess}>Токен сохранён</span> */
export const badgeSuccess =
  'inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-200';

/** Предупредительный бейдж-пилюля. Пример: <span className={badgeWarning}>Не настроен</span> */
export const badgeWarning =
  'inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800 dark:bg-amber-400/10 dark:text-amber-100';

/** Нейтральный/приглушённый бейдж-пилюля. Пример: <span className={badgeMuted}>org_admin</span> */
export const badgeMuted =
  'inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600 dark:bg-gray-700 dark:text-gray-300';
