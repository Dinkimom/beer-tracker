import { action, computed, makeObservable, observable } from 'mobx';

/** Пределы масштаба доски: мельче текст карточек не читается, крупнее — экран почти пустой. */
export const PLANNER_ZOOM_MIN = 0.5;
export const PLANNER_ZOOM_MAX = 1.5;

/** Чувствительность колеса: щелчок мыши (~100 px) — около 14%, щипок тачпада — доли процента. */
const WHEEL_ZOOM_SENSITIVITY = 0.0015;

function clampZoom(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.min(PLANNER_ZOOM_MAX, Math.max(PLANNER_ZOOM_MIN, value));
}

/**
 * Масштаб свимлейна: вся доска уменьшается или увеличивается целиком (CSS `zoom`), размеры ячеек
 * и карточек в раскладке не меняются. Плавный, без шагов; при смене спринта не сбрасывается.
 */
export class PlannerZoomView {
  /** Масштаб, выбранный пользователем; на доске он действует, только пока вид доски его поддерживает. */
  value = 1;

  /** Вид доски масштабируется (свимлейн с прокруткой); на канбане масштаба нет. */
  available = false;

  constructor() {
    makeObservable(this, {
      available: observable,
      effective: computed,
      isZoomed: computed,
      percent: computed,
      reset: action.bound,
      setAvailable: action.bound,
      setValue: action.bound,
      value: observable,
      zoomByWheel: action.bound,
    });
  }

  /** Масштаб, с которым сейчас нарисована доска. */
  get effective(): number {
    return this.available ? this.value : 1;
  }

  get isZoomed(): boolean {
    return this.available && this.percent !== 100;
  }

  get percent(): number {
    return Math.round(this.value * 100);
  }

  setAvailable(available: boolean): void {
    this.available = available;
  }

  setValue(value: number): void {
    this.value = clampZoom(value);
  }

  /** Новый масштаб после прокрутки колеса на `deltaY` пикселей (вверх — крупнее). */
  zoomByWheel(deltaY: number): number {
    this.setValue(this.value * Math.exp(-deltaY * WHEEL_ZOOM_SENSITIVITY));
    return this.value;
  }

  reset(): void {
    this.value = 1;
  }
}
