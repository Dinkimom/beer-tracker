import type { ExcalidrawCommentScene } from '@/lib/comments/excalidrawCommentPayload';

import { readExcalidrawElementText } from '@/lib/comments/excalidrawSceneText';
import { isRecord } from '@/lib/isRecord';

type SceneElement = Record<string, unknown> & { id: string };

/** `[x, y, ширина, высота]` в пикселях холста от левого верхнего угла схемы, целые. */
type Box = [number, number, number, number];
type Point = [number, number];

/** Фигура схемы: `id` короткий (`n1`, `n2`…), не id элемента Excalidraw. Узлы — в порядке чтения. */
interface DiagramGraphNode {
  box: Box;
  /** Заливка, если не прозрачная (`#hex`). */
  fill?: string;
  /** Группа Excalidraw (`g1`…) — элементы, сгруппированные вместе; только у групп из 2+ узлов. */
  group?: string;
  id: string;
  /** Узел, внутри которого лежит этот: наименьшая рамка / фигура / фрейм, целиком его содержащая. */
  in?: string;
  label: string | null;
  /** Тип элемента Excalidraw: rectangle, ellipse, diamond, text, frame, image… */
  shape: string;
  /** Цвет линии или текста, если не стандартный чёрный (`#hex`). */
  stroke?: string;
}

/**
 * Стрелка. `from`/`to` — id узлов, `null` — конец ни к чему не привязан: тогда `fromPoint`/`toPoint`
 * — где он, `fromNear`/`toNear` — ближайший к нему узел. `heads`: `both` — наконечники с двух сторон,
 * `none` — без наконечников; по умолчанию from → to.
 */
interface DiagramGraphEdge {
  from: string | null;
  fromNear?: string;
  fromPoint?: Point;
  heads?: 'both' | 'none';
  label?: string;
  to: string | null;
  toNear?: string;
  toPoint?: Point;
}

export interface DiagramGraph {
  edges: DiagramGraphEdge[];
  nodes: DiagramGraphNode[];
}

const NODE_TYPES = new Set(['diamond', 'ellipse', 'embeddable', 'frame', 'image', 'magicframe', 'rectangle', 'text']);
const CONTAINER_TYPES = new Set(['diamond', 'ellipse', 'frame', 'magicframe', 'rectangle']);
const DEFAULT_STROKES = new Set(['#000000', '#1e1e1e']);
/** Допуск «лежит внутри»: рамку рисуют от руки, текст может чуть заходить на край. */
const CONTAIN_SLACK = 4;

interface RawNode {
  box: Box;
  element: SceneElement;
  label: string | null;
}

interface RawEnd {
  node: string | null;
  point: Point | null;
}

function num(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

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

/** Рамка элемента; у фигуры с отрицательной шириной (тянули влево) — нормализованная. */
function elementBox(element: SceneElement): Box {
  const width = num(element.width);
  const height = num(element.height);
  const x = num(element.x) + Math.min(0, width);
  const y = num(element.y) + Math.min(0, height);
  return [x, y, Math.abs(width), Math.abs(height)];
}

function arrowEndPoint(arrow: SceneElement, which: 'end' | 'start'): Point | null {
  const points = Array.isArray(arrow.points) ? arrow.points : [];
  const point: unknown = which === 'start' ? points[0] : points.at(-1);
  if (!Array.isArray(point)) {
    return null;
  }
  return [num(arrow.x) + num(point[0]), num(arrow.y) + num(point[1])];
}

function bindingTarget(binding: unknown, nodeIds: Set<string>): string | null {
  if (!isRecord(binding) || typeof binding.elementId !== 'string') {
    return null;
  }
  return nodeIds.has(binding.elementId) ? binding.elementId : null;
}

function arrowEnd(arrow: SceneElement, which: 'end' | 'start', nodeIds: Set<string>): RawEnd {
  const node = bindingTarget(which === 'start' ? arrow.startBinding : arrow.endBinding, nodeIds);
  return { node, point: node === null ? arrowEndPoint(arrow, which) : null };
}

function contains(outer: Box, inner: Box): boolean {
  return (
    inner[0] >= outer[0] - CONTAIN_SLACK &&
    inner[1] >= outer[1] - CONTAIN_SLACK &&
    inner[0] + inner[2] <= outer[0] + outer[2] + CONTAIN_SLACK &&
    inner[1] + inner[3] <= outer[1] + outer[3] + CONTAIN_SLACK
  );
}

function area(box: Box): number {
  return box[2] * box[3];
}

/** Наименьший контейнер, целиком содержащий узел; иначе фрейм Excalidraw (`frameId`). */
function parentOf(node: RawNode, nodes: RawNode[]): string | null {
  let best: RawNode | null = null;
  for (const candidate of nodes) {
    const isBigger = area(candidate.box) > area(node.box);
    if (candidate === node || !CONTAINER_TYPES.has(String(candidate.element.type)) || !isBigger) {
      continue;
    }
    if (contains(candidate.box, node.box) && (!best || area(candidate.box) < area(best.box))) {
      best = candidate;
    }
  }
  if (best) {
    return best.element.id;
  }
  const frameId = node.element.frameId;
  return typeof frameId === 'string' && nodes.some((other) => other.element.id === frameId) ? frameId : null;
}

/** Самая внутренняя группа элемента — только если в ней 2+ узла. */
function innerGroups(nodes: RawNode[]): Map<string, string> {
  const inner = new Map<string, string>();
  const sizes = new Map<string, number>();
  for (const node of nodes) {
    const groupIds = node.element.groupIds;
    const first: unknown = Array.isArray(groupIds) ? groupIds[0] : undefined;
    if (typeof first === 'string') {
      inner.set(node.element.id, first);
      sizes.set(first, (sizes.get(first) ?? 0) + 1);
    }
  }
  const shortGroup = new Map<string, string>();
  const out = new Map<string, string>();
  for (const [elementId, groupId] of inner) {
    if ((sizes.get(groupId) ?? 0) < 2) {
      continue;
    }
    if (!shortGroup.has(groupId)) {
      shortGroup.set(groupId, `g${shortGroup.size + 1}`);
    }
    out.set(elementId, shortGroup.get(groupId) ?? '');
  }
  return out;
}

function colors(element: SceneElement): Pick<DiagramGraphNode, 'fill' | 'stroke'> {
  const out: Pick<DiagramGraphNode, 'fill' | 'stroke'> = {};
  const fill = element.backgroundColor;
  if (typeof fill === 'string' && fill !== 'transparent' && element.type !== 'text') {
    out.fill = fill;
  }
  const stroke = element.strokeColor;
  if (typeof stroke === 'string' && !DEFAULT_STROKES.has(stroke.toLowerCase())) {
    out.stroke = stroke;
  }
  return out;
}

/** Порядок чтения: сверху вниз, в одной полосе (верх внутри половины высоты) — слева направо. */
function readingOrder(a: RawNode, b: RawNode): number {
  const rowTolerance = Math.max(8, Math.min(a.box[3], b.box[3]) / 2);
  if (Math.abs(a.box[1] - b.box[1]) > rowTolerance) {
    return a.box[1] - b.box[1];
  }
  return a.box[0] - b.box[0];
}

function distanceToBox(point: Point, box: Box): number {
  const dx = Math.max(box[0] - point[0], 0, point[0] - (box[0] + box[2]));
  const dy = Math.max(box[1] - point[1], 0, point[1] - (box[1] + box[3]));
  return Math.hypot(dx, dy);
}

function nearestNode(point: Point, nodes: RawNode[]): string | null {
  let best: { distance: number; id: string } | null = null;
  for (const node of nodes) {
    const distance = distanceToBox(point, node.box);
    if (!best || distance < best.distance) {
      best = { distance, id: node.element.id };
    }
  }
  return best?.id ?? null;
}

interface RawEdge {
  end: RawEnd;
  heads?: 'both' | 'none';
  label?: string;
  start: RawEnd;
}

function rawEdge(arrow: SceneElement, nodeIds: Set<string>, labels: Map<string, string>): RawEdge {
  const startHead = typeof arrow.startArrowhead === 'string';
  const endHead = typeof arrow.endArrowhead === 'string';
  const first = arrowEnd(arrow, 'start', nodeIds);
  const last = arrowEnd(arrow, 'end', nodeIds);
  const reversed = startHead && !endHead;
  const edge: RawEdge = reversed ? { end: first, start: last } : { end: last, start: first };
  if (startHead === endHead) {
    edge.heads = startHead ? 'both' : 'none';
  }
  const label = labels.get(arrow.id);
  if (label) {
    edge.label = label;
  }
  return edge;
}

/** Начало координат схемы — левый верхний угол всех узлов и свободных концов стрелок. */
function sceneOrigin(nodes: RawNode[], edges: RawEdge[]): Point {
  const xs = nodes.map((node) => node.box[0]);
  const ys = nodes.map((node) => node.box[1]);
  for (const edge of edges) {
    for (const end of [edge.start, edge.end]) {
      if (end.point) {
        xs.push(end.point[0]);
        ys.push(end.point[1]);
      }
    }
  }
  return [xs.length > 0 ? Math.min(...xs) : 0, ys.length > 0 ? Math.min(...ys) : 0];
}

/**
 * Граф схемы Excalidraw для агента: все фигуры, тексты, фреймы и картинки с рамкой (`box`), вложенностью
 * (`in`), группами и цветами, плюс все стрелки — привязанные к узлам концы по `startBinding` /
 * `endBinding`, свободные — точкой и ближайшим узлом. Пустая схема — `null`.
 */
export function extractExcalidrawSceneGraph(scene: ExcalidrawCommentScene): DiagramGraph | null {
  const elements = liveElements(scene);
  const labels = containerLabels(elements);
  const rawNodes: RawNode[] = elements
    .filter(isNodeElement)
    .map((element) => ({ box: elementBox(element), element, label: nodeLabel(element, labels) }))
    .sort(readingOrder);
  const nodeIds = new Set(rawNodes.map((node) => node.element.id));
  const rawEdges = elements
    .filter((element) => element.type === 'arrow')
    .map((arrow) => rawEdge(arrow, nodeIds, labels));
  if (rawNodes.length === 0 && rawEdges.length === 0) {
    return null;
  }

  const origin = sceneOrigin(rawNodes, rawEdges);
  const shortId = new Map(rawNodes.map((node, index) => [node.element.id, `n${index + 1}`]));
  const toShort = (raw: string | null) => (raw === null ? null : (shortId.get(raw) ?? null));
  const local = (point: Point): Point => [Math.round(point[0] - origin[0]), Math.round(point[1] - origin[1])];
  const groups = innerGroups(rawNodes);

  const nodes = rawNodes.map((node): DiagramGraphNode => {
    const [x, y] = local([node.box[0], node.box[1]]);
    const parent = toShort(parentOf(node, rawNodes));
    const group = groups.get(node.element.id);
    return {
      id: shortId.get(node.element.id) ?? '',
      shape: String(node.element.type),
      label: node.label,
      box: [x, y, Math.round(node.box[2]), Math.round(node.box[3])],
      ...(parent ? { in: parent } : {}),
      ...(group ? { group } : {}),
      ...colors(node.element),
    };
  });

  const edges = rawEdges.map((edge): DiagramGraphEdge => {
    const out: DiagramGraphEdge = { from: toShort(edge.start.node), to: toShort(edge.end.node) };
    if (edge.start.point) {
      out.fromPoint = local(edge.start.point);
      const near = toShort(nearestNode(edge.start.point, rawNodes));
      if (near) {
        out.fromNear = near;
      }
    }
    if (edge.end.point) {
      out.toPoint = local(edge.end.point);
      const near = toShort(nearestNode(edge.end.point, rawNodes));
      if (near) {
        out.toNear = near;
      }
    }
    return { ...out, ...(edge.heads ? { heads: edge.heads } : {}), ...(edge.label ? { label: edge.label } : {}) };
  });
  return { edges, nodes };
}
