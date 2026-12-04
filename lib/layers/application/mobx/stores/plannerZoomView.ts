import { action, computed, makeObservable, observable } from 'mobx';

/** Пределы масштаба доски: мельче текст карточек не читается, крупнее — экран почти пустой. */
export const PLANNER_ZOOM_MIN = 0.5;
export const PLANNER_ZOOM_MAX = 1.5;

/** Ступени кнопок «−» и «+»: от любого масштаба кнопка ведёт к ближайшей ступени в свою сторону. */
const PLANNER_ZOOM_STEPS = [PLANNER_ZOOM_MIN, 0.67, 0.75, 0.9, 1, 1.1, 1.25, PLANNER_ZOOM_MAX];

/** Масштаб ближе этого к ступени считается стоящим на ней (колесо даёт дробные значения). */
const STEP_EPSILON = 0.005;

/** Чувствительность колеса: щелчок мыши (~100 px) — около 14%, щипок тачпада — доли процента. */
const WHEEL_ZOOM_SENSITIVITY = 0.0015;

/** Во сколько раз меняет масштаб прокрутка колеса на `deltaY` пикселей (вверх — крупнее). */
export function wheelZoomFactor(deltaY: number): number {
  return Math.exp(-deltaY * WHEEL_ZOOM_SENSITIVITY);
}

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
      canZoomIn: computed,
      canZoomOut: computed,
      effective: computed,
      isZoomed: computed,
      percent: computed,
      reset: action.bound,
      setAvailable: action.bound,
      setValue: action.bound,
      value: observable,
      zoomBy: action.bound,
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

  get canZoomIn(): boolean {
    return this.value < PLANNER_ZOOM_MAX - STEP_EPSILON;
  }

  get canZoomOut(): boolean {
    return this.value > PLANNER_ZOOM_MIN + STEP_EPSILON;
  }

  /** Масштаб, к которому ведёт кнопка «+» (`in`) или «−» (`out`): следующая ступень в эту сторону. */
  stepTarget(direction: 'in' | 'out'): number {
    if (direction === 'in') {
      return PLANNER_ZOOM_STEPS.find((step) => step > this.value + STEP_EPSILON) ?? PLANNER_ZOOM_MAX;
    }
    return PLANNER_ZOOM_STEPS.findLast((step) => step < this.value - STEP_EPSILON) ?? PLANNER_ZOOM_MIN;
  }

  setAvailable(available: boolean): void {
    this.available = available;
  }

  setValue(value: number): void {
    this.value = clampZoom(value);
  }

  /** Умножить масштаб на `factor` (колесо, щипок тачпада в Safari); возвращает новый. */
  zoomBy(factor: number): number {
    this.setValue(this.value * factor);
    return this.value;
  }

  /** Новый масштаб после прокрутки колеса на `deltaY` пикселей (вверх — крупнее). */
  zoomByWheel(deltaY: number): number {
    return this.zoomBy(wheelZoomFactor(deltaY));
  }

  reset(): void {
    this.value = 1;
  }
}
