import type { ExcalidrawCommentScene } from '@/lib/comments/excalidrawCommentPayload';

import { readExcalidrawElementText } from '@/lib/comments/excalidrawSceneText';
import { isRecord } from '@/lib/isRecord';

type SceneElement = Record<string, unknown> & { id: string };

/** Фигура схемы: `id` короткий (`n1`, `n2`…), не id элемента Excalidraw. */
interface DiagramGraphNode {
  id: string;
  label: string | null;
  /** Тип элемента Excalidraw: rectangle, ellipse, diamond, text, frame, image… */
  shape: string;
}

/**
 * Стрелка между фигурами. `from`/`to` — id узлов, `null` — конец ни к чему не привязан.
 * `heads`: `both` — наконечники с двух сторон, `none` — без наконечников; по умолчанию from → to.
 */
interface DiagramGraphEdge {
  from: string | null;
  heads?: 'both' | 'none';
  label?: string;
  to: string | null;
}

export interface DiagramGraph {
  edges: DiagramGraphEdge[];
  nodes: DiagramGraphNode[];
}

const NODE_TYPES = new Set(['diamond', 'ellipse', 'embeddable', 'frame', 'image', 'magicframe', 'rectangle', 'text']);

function liveElements(scene: ExcalidrawCommentScene): SceneElement[] {
  return scene.elements.filter(
    (element): element is SceneElement =>
      isRecord(element) && element.isDeleted !== true && typeof element.id === 'string'
  );
}

/** Подписи внутри фигур и на стрелках: текст с `containerId`. */
function containerLabels(elements: SceneElement[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const element of elements) {
    if (element.type !== 'text' || typeof element.containerId !== 'string') {
      continue;
    }
    const text = readExcalidrawElementText(element);
    if (text) {
      out.set(element.containerId, text);
    }
  }
  return out;
}

function isNodeElement(element: SceneElement): boolean {
  return typeof element.type === 'string' && NODE_TYPES.has(element.type) && typeof element.containerId !== 'string';
}

function nodeLabel(element: SceneElement, labels: Map<string, string>): string | null {
  if (element.type === 'text') {
    return readExcalidrawElementText(element);
  }
  if (element.type === 'frame' || element.type === 'magicframe') {
    return typeof element.name === 'string' && element.name.trim() ? element.name.trim() : null;
  }
  return labels.get(element.id) ?? null;
}

function bindingTarget(binding: unknown, nodeIds: Set<string>): string | null {
  if (!isRecord(binding) || typeof binding.elementId !== 'string') {
    return null;
  }
  return nodeIds.has(binding.elementId) ? binding.elementId : null;
}

function hasHead(value: unknown): boolean {
  return typeof value === 'string';
}

function arrowEdge(arrow: SceneElement, nodeIds: Set<string>, labels: Map<string, string>): DiagramGraphEdge | null {
  const start = bindingTarget(arrow.startBinding, nodeIds);
  const end = bindingTarget(arrow.endBinding, nodeIds);
  if (start === null && end === null) {
    return null;
  }
  const label = labels.get(arrow.id);
  const startHead = hasHead(arrow.startArrowhead);
  const endHead = hasHead(arrow.endArrowhead);
  const reversed = startHead && !endHead;
  const edge: DiagramGraphEdge = reversed ? { from: end, to: start } : { from: start, to: end };
  if (startHead === endHead) {
    edge.heads = startHead ? 'both' : 'none';
  }
  if (label) {
    edge.label = label;
  }
  return edge;
}

/**
 * Граф схемы Excalidraw для агента: фигуры с подписями и стрелки между ними (по привязкам
 * `startBinding` / `endBinding`). Узлы без подписи попадают, только если к ним идёт стрелка;
 * свободный текст без стрелок остаётся в `extractExcalidrawSceneText`. Нет ни одной стрелки — `null`.
 */
export function extractExcalidrawSceneGraph(scene: ExcalidrawCommentScene): DiagramGraph | null {
  const elements = liveElements(scene);
  const labels = containerLabels(elements);
  const nodeElements = elements.filter(isNodeElement);
  const nodeIds = new Set(nodeElements.map((element) => element.id));

  const rawEdges = elements
    .filter((element) => element.type === 'arrow')
    .flatMap((arrow) => arrowEdge(arrow, nodeIds, labels) ?? []);
  if (rawEdges.length === 0) {
    return null;
  }

  const connected = new Set(rawEdges.flatMap((edge) => [edge.from, edge.to]));
  const shortId = new Map<string, string>();
  const nodes: DiagramGraphNode[] = [];
  for (const element of nodeElements) {
    const label = nodeLabel(element, labels);
    if (label === null && !connected.has(element.id)) {
      continue;
    }
    const id = `n${nodes.length + 1}`;
    shortId.set(element.id, id);
    nodes.push({ id, label, shape: String(element.type) });
  }

  const toShort = (raw: string | null) => (raw === null ? null : (shortId.get(raw) ?? null));
  const edges = rawEdges.map((edge) => ({ ...edge, from: toShort(edge.from), to: toShort(edge.to) }));
  return { edges, nodes };
}
