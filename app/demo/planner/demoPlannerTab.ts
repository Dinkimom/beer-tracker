import { useCallback, useSyncExternalStore } from 'react';

import { SPRINT_TABS, type SprintTab } from '@/components/PageHeader';

const DEFAULT_TAB: SprintTab = 'board';

/** Вкладка из строки запроса (`?tab=metrics`); нет параметра или значение незнакомое — доска. */
export function sprintTabFromSearch(search: string): SprintTab {
  const value = new URLSearchParams(search).get('tab');
  return SPRINT_TABS.find((tab) => tab === value) ?? DEFAULT_TAB;
}

/** Строка запроса с вкладкой: остальные параметры (`fixture`, `tracker`) сохраняются, доска в адрес не пишется. */
export function searchWithSprintTab(search: string, tab: SprintTab): string {
  const params = new URLSearchParams(search);
  if (tab === DEFAULT_TAB) {
    params.delete('tab');
  } else {
    params.set('tab', tab);
  }
  const next = params.toString();
  return next ? `?${next}` : '';
}

const listeners = new Set<() => void>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener('popstate', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('popstate', onChange);
  };
}

const tabFromLocation = () => sprintTabFromSearch(window.location.search);
const serverTab = () => DEFAULT_TAB;

/**
 * Вкладка демо-планера живёт в адресе, как у боевого (`?tab=`): ссылку сразу на роадмэп или метрики можно
 * переслать. Адрес читается из `window.location`, а не через `useSearchParams`: демо собирается и статикой
 * (GitHub Pages), где тот требует Suspense-границы.
 */
export function useDemoPlannerTab(): [SprintTab, (tab: SprintTab) => void] {
  const tab = useSyncExternalStore(subscribe, tabFromLocation, serverTab);
  const setTab = useCallback((next: SprintTab) => {
    const { hash, pathname, search } = window.location;
    window.history.replaceState(window.history.state, '', `${pathname}${searchWithSprintTab(search, next)}${hash}`);
    listeners.forEach((notify) => notify());
  }, []);
  return [tab, setTab];
}
