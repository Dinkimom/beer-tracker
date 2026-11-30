import { describe, expect, it } from 'vitest';

import { mergeExcalidrawScenes } from './excalidrawSceneMerge';

function el(id: string, version: number, extra: Record<string, unknown> = {}) {
  return { id, type: 'rectangle', version, versionNonce: 100, ...extra };
}

describe('mergeExcalidrawScenes', () => {
  it('keeps elements another person added after this copy was opened', () => {
    const stored = { v: 1 as const, elements: [el('a', 1), el('b', 1)] };
    const incoming = { v: 1 as const, elements: [el('a', 1), el('c', 1)] };

    const merged = mergeExcalidrawScenes(stored, incoming);

    expect(merged.elements.map((e) => (e as { id: string }).id)).toEqual(['a', 'b', 'c']);
  });

  it('takes the higher version of the same element from either side', () => {
    const stored = { v: 1 as const, elements: [el('a', 5, { x: 50 }), el('b', 1, { x: 1 })] };
    const incoming = { v: 1 as const, elements: [el('a', 2, { x: 20 }), el('b', 3, { x: 3 })] };

    const merged = mergeExcalidrawScenes(stored, incoming);

    expect(merged.elements).toEqual([el('a', 5, { x: 50 }), el('b', 3, { x: 3 })]);
  });

  it('breaks a version tie by the lower versionNonce, like Excalidraw', () => {
    const stored = { v: 1 as const, elements: [el('a', 2, { versionNonce: 10, x: 1 })] };
    const incoming = { v: 1 as const, elements: [el('a', 2, { versionNonce: 20, x: 2 })] };

    expect(mergeExcalidrawScenes(stored, incoming).elements).toEqual(stored.elements);
    expect(mergeExcalidrawScenes(incoming, stored).elements).toEqual(stored.elements);
  });

  it('does not bring back an element deleted in a newer version', () => {
    const stored = { v: 1 as const, elements: [el('a', 1)] };
    const incoming = { v: 1 as const, elements: [el('a', 2, { isDeleted: true })] };

    expect(mergeExcalidrawScenes(stored, incoming).elements).toEqual([el('a', 2, { isDeleted: true })]);
    expect(mergeExcalidrawScenes(incoming, stored).elements).toEqual([
      el('a', 2, { isDeleted: true }),
    ]);
  });

  it('orders layers by fractional index when every element has one', () => {
    const stored = { v: 1 as const, elements: [el('a', 1, { index: 'a0' }), el('b', 1, { index: 'a2' })] };
    const incoming = { v: 1 as const, elements: [el('c', 1, { index: 'a1' })] };

    const merged = mergeExcalidrawScenes(stored, incoming);

    expect(merged.elements.map((e) => (e as { id: string }).id)).toEqual(['a', 'c', 'b']);
  });

  it('unions files and takes name and background from the incoming copy', () => {
    const stored = {
      v: 1 as const,
      name: 'Old',
      appState: { viewBackgroundColor: '#fff' },
      elements: [],
      files: { f1: { id: 'f1' } },
    };
    const incoming = {
      v: 1 as const,
      name: 'New',
      appState: { viewBackgroundColor: '#000' },
      elements: [],
      files: { f2: { id: 'f2' } },
    };

    expect(mergeExcalidrawScenes(stored, incoming)).toEqual({
      v: 1,
      name: 'New',
      appState: { viewBackgroundColor: '#000' },
      elements: [],
      files: { f1: { id: 'f1' }, f2: { id: 'f2' } },
    });
  });
});
