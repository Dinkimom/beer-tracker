import { describe, expect, it } from 'vitest';

import { extractExcalidrawSceneGraph } from './excalidrawSceneGraph';

const arrow = (id: string, from: string | null, to: string | null, extra: Record<string, unknown> = {}) => ({
  endArrowhead: 'arrow',
  endBinding: to ? { elementId: to } : null,
  id,
  startArrowhead: null,
  startBinding: from ? { elementId: from } : null,
  type: 'arrow',
  ...extra,
});

describe('extractExcalidrawSceneGraph', () => {
  it('builds nodes from labelled shapes and edges from bound arrows', () => {
    expect(
      extractExcalidrawSceneGraph({
        elements: [
          { id: 'api', type: 'rectangle' },
          { containerId: 'api', id: 'api-text', originalText: 'API', type: 'text' },
          { id: 'queue', type: 'ellipse' },
          { containerId: 'queue', id: 'queue-text', text: 'Queue', type: 'text' },
          arrow('a1', 'api', 'queue'),
          { containerId: 'a1', id: 'a1-text', text: 'enqueue', type: 'text' },
        ],
        v: 1,
      })
    ).toEqual({
      edges: [{ from: 'n1', label: 'enqueue', to: 'n2' }],
      nodes: [
        { id: 'n1', label: 'API', shape: 'rectangle' },
        { id: 'n2', label: 'Queue', shape: 'ellipse' },
      ],
    });
  });

  it('returns null when the scene has no bound arrows', () => {
    expect(
      extractExcalidrawSceneGraph({
        elements: [{ id: 'free', text: 'Just text', type: 'text' }, arrow('a', null, null)],
        v: 1,
      })
    ).toBeNull();
  });

  it('keeps an unlabelled shape only when an arrow touches it', () => {
    const graph = extractExcalidrawSceneGraph({
      elements: [
        { id: 'lonely', type: 'rectangle' },
        { id: 'box', type: 'diamond' },
        { id: 'note', text: 'Start', type: 'text' },
        arrow('a', 'note', 'box'),
      ],
      v: 1,
    });
    expect(graph?.nodes).toEqual([
      { id: 'n1', label: null, shape: 'diamond' },
      { id: 'n2', label: 'Start', shape: 'text' },
    ]);
    expect(graph?.edges).toEqual([{ from: 'n2', to: 'n1' }]);
  });

  it('normalises arrow direction and marks double and headless arrows', () => {
    const graph = extractExcalidrawSceneGraph({
      elements: [
        { id: 'a', name: 'Frame A', type: 'frame' },
        { id: 'b', text: 'B', type: 'text' },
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

  it('drops deleted elements and leaves a dangling end as null', () => {
    const graph = extractExcalidrawSceneGraph({
      elements: [
        { id: 'a', text: 'A', type: 'text' },
        { id: 'gone', isDeleted: true, text: 'Gone', type: 'text' },
        arrow('x', 'a', 'gone'),
        arrow('deleted', 'a', 'a', { isDeleted: true }),
      ],
      v: 1,
    });
    expect(graph).toEqual({
      edges: [{ from: 'n1', to: null }],
      nodes: [{ id: 'n1', label: 'A', shape: 'text' }],
    });
  });
});
