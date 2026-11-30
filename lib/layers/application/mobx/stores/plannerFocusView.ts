import { action, makeObservable, observable } from 'mobx';

/** Что подсвечено на доске и по какому имени она отфильтрована. */
export class PlannerFocusView {
  /** Глобальный фильтр по имени/ключу в планере. */
  globalNameFilter = '';

  /**
   * Чьи карточки подсвечены из полосы нагрузки (режим «по фичам»): id человека доски или ключ
   * «ничьих» карточек; остальные карточки гаснут.
   */
  loadPersonKey: string | null = null;

  /** Подсветка карточки после перехода из уведомления. */
  notificationFocusTaskId: string | null = null;

  /** Пара «призрак предложения ↔ оригинал» при наведении. */
  planPatchFocusTaskId: string | null = null;

  /** Наведение на черновик-замену заметки: swimlane-id оригинала — он и копия в кольце фокуса. */
  planPatchNoteFocusTaskId: string | null = null;

  constructor() {
    makeObservable(this, {
      clearNotificationFocusTaskId: action.bound,
      globalNameFilter: observable,
      loadPersonKey: observable,
      notificationFocusTaskId: observable,
      planPatchFocusTaskId: observable,
      planPatchNoteFocusTaskId: observable,
      reset: action.bound,
      setGlobalNameFilter: action.bound,
      setLoadPersonKey: action.bound,
      setNotificationFocusTaskId: action.bound,
      setPlanPatchFocusTaskId: action.bound,
      setPlanPatchNoteFocusTaskId: action.bound,
    });
  }

  setGlobalNameFilter(value: string): void {
    this.globalNameFilter = value;
  }

  setLoadPersonKey(key: string | null): void {
    this.loadPersonKey = key;
  }

  setNotificationFocusTaskId(id: string | null): void {
    this.notificationFocusTaskId = id;
  }

  clearNotificationFocusTaskId(): void {
    this.notificationFocusTaskId = null;
  }

  setPlanPatchFocusTaskId(id: string | null): void {
    this.planPatchFocusTaskId = id;
  }

  setPlanPatchNoteFocusTaskId(id: string | null): void {
    this.planPatchNoteFocusTaskId = id;
  }

  reset(): void {
    this.globalNameFilter = '';
    this.loadPersonKey = null;
    this.notificationFocusTaskId = null;
    this.planPatchFocusTaskId = null;
    this.planPatchNoteFocusTaskId = null;
  }
}
