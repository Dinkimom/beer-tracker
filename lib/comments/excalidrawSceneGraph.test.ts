import { describe, expect, it } from 'vitest';

import { extractExcalidrawSceneGraph } from './excalidrawSceneGraph';

const arrow = (id: string, from: string | null, to: string | null, extra: Record<string, unknown> = {}) => ({
  endArrowhead: 'arrow',
  endBinding: to ? { elementId: to } : null,
  height: 0,
  id,
  points: [
    [0, 0],
    [100, 0],
  ],
  startArrowhead: null,
  startBinding: from ? { elementId: from } : null,
  type: 'arrow',
  width: 100,
  x: 0,
  y: 0,
  ...extra,
});

const box = (x: number, y: number, width: number, height: number) => ({ height, width, x, y });

describe('extractExcalidrawSceneGraph', () => {
  it('builds nodes from labelled shapes and edges from bound arrows', () => {
    expect(
      extractExcalidrawSceneGraph({
        elements: [
          { id: 'api', type: 'rectangle', ...box(100, 50, 120, 60) },
          { containerId: 'api', id: 'api-text', originalText: 'API', type: 'text', ...box(110, 60, 30, 20) },
          { id: 'queue', type: 'ellipse', ...box(400, 50, 120, 60) },
          { containerId: 'queue', id: 'queue-text', text: 'Queue', type: 'text', ...box(410, 60, 30, 20) },
          arrow('a1', 'api', 'queue'),
          { containerId: 'a1', id: 'a1-text', text: 'enqueue', type: 'text' },
        ],
        v: 1,
      })
    ).toEqual({
      edges: [{ from: 'n1', label: 'enqueue', to: 'n2' }],
      nodes: [
        { box: [0, 0, 120, 60], id: 'n1', label: 'API', shape: 'rectangle' },
        { box: [300, 0, 120, 60], id: 'n2', label: 'Queue', shape: 'ellipse' },
      ],
    });
  });

  it('returns null for an empty scene', () => {
    expect(extractExcalidrawSceneGraph({ elements: [{ id: 'x', isDeleted: true, type: 'text' }], v: 1 })).toBeNull();
  });

  it('tells which step box each repeated caption sits in, in reading order', () => {
    // Два шага рамками, в каждом одинаковая подпись «Делает Адилет» и свой список — без стрелок.
    const graph = extractExcalidrawSceneGraph({
      elements: [
        { id: 'list2', text: 'Что нужно: B', type: 'text', ...box(420, 80, 150, 40) },
        { id: 'step2', type: 'rectangle', ...box(400, 0, 200, 200) },
        { id: 'step1', type: 'rectangle', ...box(0, 0, 200, 200) },
        { id: 'who1', text: 'Делает Адилет', type: 'text', ...box(20, 20, 120, 20) },
        { id: 'who2', text: 'Делает Адилет', type: 'text', ...box(420, 20, 120, 20) },
        { id: 'list1', text: 'Что нужно: A', type: 'text', ...box(20, 80, 150, 40) },
      ],
      v: 1,
    });
    expect(graph?.edges).toEqual([]);
    expect(graph?.nodes.map(({ id, in: parent, label }) => ({ id, in: parent, label }))).toEqual([
      { id: 'n1', in: undefined, label: null },
      { id: 'n2', in: undefined, label: null },
      { id: 'n3', in: 'n1', label: 'Делает Адилет' },
      { id: 'n4', in: 'n2', label: 'Делает Адилет' },
      { id: 'n5', in: 'n1', label: 'Что нужно: A' },
      { id: 'n6', in: 'n2', label: 'Что нужно: B' },
    ]);
  });

  it('keeps a loose arrow with its end points and the nearest node', () => {
    const graph = extractExcalidrawSceneGraph({
      elements: [
        { id: 'a', text: 'A', type: 'text', ...box(0, 0, 40, 20) },
        { id: 'b', text: 'B', type: 'text', ...box(300, 0, 40, 20) },
        arrow('half', 'a', null, { points: [[0, 0], [250, 5]], x: 45, y: 10 }),
        arrow('free', null, null, { points: [[0, 0], [0, 100]], x: 20, y: 40 }),
      ],
      v: 1,
    });
    expect(graph?.edges).toEqual([
      { from: 'n1', to: null, toNear: 'n2', toPoint: [295, 15] },
      { from: null, fromNear: 'n1', fromPoint: [20, 40], to: null, toNear: 'n1', toPoint: [20, 140] },
    ]);
  });

  it('reports colours, Excalidraw groups and frame membership', () => {
    const graph = extractExcalidrawSceneGraph({
      elements: [
        { id: 'f', name: 'Шаг 2', type: 'frame', ...box(0, 0, 500, 300) },
        { backgroundColor: '#ffc9c9', groupIds: ['g-x'], id: 'r', strokeColor: '#1e1e1e', type: 'rectangle', ...box(20, 40, 100, 60) },
        { frameId: 'f', groupIds: ['g-x'], id: 't', strokeColor: '#e03131', text: 'Риск', type: 'text', ...box(600, 40, 40, 20) },
        { fileId: 'file1', groupIds: ['g-alone'], id: 'img', type: 'image', ...box(200, 40, 80, 80) },
      ],
      v: 1,
    });
    expect(graph?.nodes).toEqual([
      { box: [0, 0, 500, 300], id: 'n1', label: 'Шаг 2', shape: 'frame' },
      { box: [20, 40, 100, 60], fill: '#ffc9c9', group: 'g1', id: 'n2', in: 'n1', label: null, shape: 'rectangle' },
      { box: [200, 40, 80, 80], id: 'n3', in: 'n1', label: null, shape: 'image' },
      { box: [600, 40, 40, 20], group: 'g1', id: 'n4', in: 'n1', label: 'Риск', shape: 'text', stroke: '#e03131' },
    ]);
  });

  it('normalises arrow direction and marks double and headless arrows', () => {
    const graph = extractExcalidrawSceneGraph({
      elements: [
        { id: 'a', name: 'Frame A', type: 'frame', ...box(0, 0, 100, 100) },
        { id: 'b', text: 'B', type: 'text', ...box(300, 0, 20, 20) },
        arrow('back', 'a', 'b', { endArrowhead: null, startArrowhead: 'arrow' }),
        arrow('both', 'a', 'b', { startArrowhead: 'triangle' }),
        arrow('line', 'a', 'b', { endArrowhead: null }),
      ],
      v: 1,
    });
    expect(graph?.edges).toEqual([
      { from: 'n2', to: 'n1' },
      { from: 'n1', heads: 'both', to: 'n2' },
      { from: 'n1', heads: 'none', to: 'n2' },
    ]);
  });

  it('drops deleted elements; an arrow to a deleted shape keeps its loose end', () => {
    const graph = extractExcalidrawSceneGraph({
      elements: [
        { id: 'a', text: 'A', type: 'text', ...box(0, 0, 20, 20) },
        { id: 'gone', isDeleted: true, text: 'Gone', type: 'text' },
        arrow('x', 'a', 'gone', { x: 20, y: 10 }),
        arrow('deleted', 'a', 'a', { isDeleted: true }),
      ],
      v: 1,
    });
    expect(graph).toEqual({
      edges: [{ from: 'n1', to: null, toNear: 'n1', toPoint: [120, 10] }],
      nodes: [{ box: [0, 0, 20, 20], id: 'n1', label: 'A', shape: 'text' }],
    });
  });
});
