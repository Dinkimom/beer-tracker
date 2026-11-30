import type { BeerTrackerTransactionQuery } from '@/lib/db';
import type { QueryResult } from 'pg';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { runBeerTrackerTransaction } from '@/lib/db';
import { setPlannerObjectStoreForTests } from '@/lib/storage/getPlannerObjectStore';
import { MemoryPlannerObjectStore } from '@/lib/storage/plannerObjectStore';

import { putSprintCommentDiagramScene } from './sprintCommentDiagramsRepository';

vi.mock('@/lib/db', () => ({
  pool: {},
  qualifyBeerTrackerTables: (sql: string) => sql,
  query: vi.fn(),
  runBeerTrackerTransaction: vi.fn(),
}));

const STORAGE_KEY = 'org/diagram.json';
const target = { commentId: 'c1', organizationId: 'org', sprintId: 7 };

function rect(id: string, version: number, extra: Record<string, unknown> = {}) {
  return { id, type: 'rectangle', version, versionNonce: 1, ...extra };
}

describe('putSprintCommentDiagramScene', () => {
  let store: MemoryPlannerObjectStore;
  let tx: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    store = new MemoryPlannerObjectStore();
    setPlannerObjectStoreForTests(store);
    tx = vi.fn((sql: string) => {
      if (sql.includes('FOR UPDATE')) {
        const size = store.objects.get(STORAGE_KEY)?.body.length ?? 0;
        return Promise.resolve({ rows: [{ byte_size: size, id: 'f1', storage_key: STORAGE_KEY }] } as QueryResult);
      }
      return Promise.resolve({ rows: [] } as unknown as QueryResult);
    });
    vi.mocked(runBeerTrackerTransaction).mockImplementation((fn) =>
      fn(tx as unknown as BeerTrackerTransactionQuery)
    );
  });

  afterEach(() => {
    setPlannerObjectStoreForTests(undefined);
  });

  it('merges two copies saved one after another instead of overwriting', async () => {
    // Оба открыли пустую схему: первый нарисовал «a», второй — «b».
    await putSprintCommentDiagramScene({ ...target, scene: { v: 1, elements: [rect('a', 1)] } });
    const second = await putSprintCommentDiagramScene({ ...target, scene: { v: 1, elements: [rect('b', 1)] } });

    expect(second).toEqual({ status: 'ok', scene: { v: 1, elements: [rect('a', 1), rect('b', 1)] } });
    const stored = JSON.parse(store.objects.get(STORAGE_KEY)!.body.toString('utf8'));
    expect(stored.elements.map((e: { id: string }) => e.id)).toEqual(['a', 'b']);
  });

  it('locks the diagram file row and writes the merged size and name', async () => {
    await putSprintCommentDiagramScene({ ...target, scene: { v: 1, name: ' Схема ', elements: [rect('a', 1)] } });

    const sqls = tx.mock.calls.map(([sql]) => sql as string);
    expect(sqls[0]).toContain('FOR UPDATE OF f');
    expect(tx.mock.calls[1]![1]).toEqual([store.objects.get(STORAGE_KEY)!.body.length, 'org', 'f1']);
    expect(tx.mock.calls[2]![1]).toEqual(['Схема', 'org', 'c1']);
  });

  it('keeps a deletion made in a newer version of the element', async () => {
    await putSprintCommentDiagramScene({ ...target, scene: { v: 1, elements: [rect('a', 2, { isDeleted: true })] } });
    const stale = await putSprintCommentDiagramScene({ ...target, scene: { v: 1, elements: [rect('a', 1)] } });

    expect(stale).toEqual({ status: 'ok', scene: { v: 1, elements: [rect('a', 2, { isDeleted: true })] } });
  });

  it('reports a missing diagram without writing anything', async () => {
    tx.mockResolvedValueOnce({ rows: [] } as unknown as QueryResult);

    const result = await putSprintCommentDiagramScene({ ...target, scene: { v: 1, elements: [] } });

    expect(result).toEqual({ status: 'not_found' });
    expect(store.objects.size).toBe(0);
  });
});
