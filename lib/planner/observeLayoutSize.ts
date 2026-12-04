/**
 * Меньше этого — не изменение размера, а округление: смена масштаба доски (CSS `zoom`) сдвигает размеры
 * всех карточек на доли пикселя, и обычный ResizeObserver срабатывает у каждой. Пересчёт текста в колбэке
 * (подгонка строк, проверка обрезки) пишет и читает раскладку — в Safari это сотни принудительных перекладок
 * и секунды на одну смену масштаба.
 */
const LAYOUT_SIZE_EPSILON_PX = 0.5;

interface Size {
  height: number;
  width: number;
}

interface Watch {
  last: Size | null;
  onResize: (size: Size) => void;
}

/**
 * Один наблюдатель на все элементы: изменения всех карточек приходят одним вызовом, и то, что колбэки
 * откладывают в микрозадачу (подгонка названий пачкой), выполняется один раз на всю доску.
 */
let shared: ResizeObserver | null = null;
const watches = new Map<Element, Watch[]>();

function deliver(entries: ResizeObserverEntry[]): void {
  for (const entry of entries) {
    const size = { height: entry.contentRect.height, width: entry.contentRect.width };
    for (const watch of watches.get(entry.target) ?? []) {
      const { last } = watch;
      if (
        last &&
        Math.abs(size.width - last.width) < LAYOUT_SIZE_EPSILON_PX &&
        Math.abs(size.height - last.height) < LAYOUT_SIZE_EPSILON_PX
      ) {
        continue;
      }
      watch.last = size;
      watch.onResize(size);
    }
  }
}

/**
 * Зовёт `onResize`, только когда размер элемента в его собственных единицах (без масштаба доски) изменился
 * хотя бы на полпикселя относительно того, при котором `onResize` звали последний раз. Первый отчёт после
 * подписки зовёт всегда. Возвращает отписку.
 */
export function observeLayoutSize(element: Element, onResize: (size: Size) => void): () => void {
  shared ??= new ResizeObserver(deliver);
  const watch: Watch = { last: null, onResize };
  const list = watches.get(element);
  if (list) {
    list.push(watch);
  } else {
    watches.set(element, [watch]);
  }
  // Повторный observe того же элемента ничего не меняет, а новому подписчику нужен первый отчёт.
  shared.unobserve(element);
  shared.observe(element);
  return () => {
    const rest = (watches.get(element) ?? []).filter((item) => item !== watch);
    if (rest.length > 0) {
      watches.set(element, rest);
      return;
    }
    watches.delete(element);
    shared?.unobserve(element);
  };
}
