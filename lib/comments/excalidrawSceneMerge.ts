import type { ExcalidrawCommentScene } from './excalidrawCommentPayload';

import { isRecord } from '@/lib/isRecord';

/**
 * Слияние двух копий сцены Excalidraw по элементам — правило самого Excalidraw (`reconcileElements`):
 * у каждого элемента `version` растёт с каждой правкой, побеждает больший; при равных версиях —
 * меньший `versionNonce`. Удаление — тоже правка (`isDeleted: true` с новой версией), поэтому
 * удалённые элементы хранятся в сцене: без них слияние вернуло бы удалённое из чужой копии.
 *
 * Сохранённая копия — `stored`, присланная — `incoming`. Элемент, которого в `incoming` нет,
 * остаётся из `stored`: присланная копия могла открыться раньше, чем его добавил другой человек.
 */
export function mergeExcalidrawScenes(
  stored: ExcalidrawCommentScene,
  incoming: ExcalidrawCommentScene
): ExcalidrawCommentScene {
  const files = mergeFiles(stored.files, incoming.files);
  const appState = incoming.appState ?? stored.appState;
  return {
    v: 1,
    elements: mergeElements(stored.elements, incoming.elements),
    ...(incoming.name ? { name: incoming.name } : {}),
    ...(appState ? { appState } : {}),
    ...(files ? { files } : {}),
  };
}

interface VersionedElement {
  id: string;
  index?: unknown;
  version?: unknown;
  versionNonce?: unknown;
}

function asVersioned(element: unknown): VersionedElement | null {
  return isRecord(element) && typeof element.id === 'string' ? (element as unknown as VersionedElement) : null;
}

function numberOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function incomingWins(stored: VersionedElement, incoming: VersionedElement): boolean {
  const storedVersion = numberOr(stored.version, 0);
  const incomingVersion = numberOr(incoming.version, 0);
  if (incomingVersion !== storedVersion) {
    return incomingVersion > storedVersion;
  }
  return numberOr(incoming.versionNonce, 0) <= numberOr(stored.versionNonce, 0);
}

function mergeElements(stored: readonly unknown[], incoming: readonly unknown[]): unknown[] {
  // Map держит порядок вставки: заменённый элемент остаётся на месте, новый — сверху.
  const merged = new Map<string, unknown>();
  for (const element of stored) {
    const versioned = asVersioned(element);
    if (versioned) {
      merged.set(versioned.id, element);
    }
  }
  for (const element of incoming) {
    const versioned = asVersioned(element);
    if (!versioned) {
      continue;
    }
    const current = asVersioned(merged.get(versioned.id));
    if (!current || incomingWins(current, versioned)) {
      merged.set(versioned.id, element);
    }
  }
  return orderByFractionalIndex([...merged.values()]);
}

/**
 * Порядок слоёв Excalidraw 0.18 — дробный индекс `index` (строки сравниваются как есть). Если он есть
 * у всех элементов, порядок берётся из него; иначе — порядок сохранённой копии, новое сверху.
 */
function orderByFractionalIndex(elements: unknown[]): unknown[] {
  const indices = elements.map((element) => asVersioned(element)?.index);
  if (!indices.every((index): index is string => typeof index === 'string')) {
    return elements;
  }
  return elements
    .map((element, position) => ({ element, index: indices[position] as string, position }))
    .sort(compareIndexed)
    .map((entry) => entry.element);
}

function compareIndexed(
  a: { index: string; position: number },
  b: { index: string; position: number }
): number {
  if (a.index === b.index) {
    return a.position - b.position;
  }
  return a.index < b.index ? -1 : 1;
}

function mergeFiles(
  stored: Record<string, unknown> | undefined,
  incoming: Record<string, unknown> | undefined
): Record<string, unknown> | undefined {
  if (!stored && !incoming) {
    return undefined;
  }
  return { ...stored, ...incoming };
}
