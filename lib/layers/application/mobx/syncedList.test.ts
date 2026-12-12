import { afterEach, describe, expect, it, vi } from 'vitest';

import { SyncedList, type SyncedListConfig } from './syncedList';

interface Row {
  id: string;
  v: number;
}

function list(sprintId: number | null, overrides: Partial<SyncedListConfig<Row, string, Row>> = {}) {
  const config: SyncedListConfig<Row, string, Row> = {
    debounceDelay: 100,
    deleteFn: vi.fn().mockResolvedValue(true),
    fetchFn: vi.fn().mockResolvedValue([]),
    getId: (row) => row.id,
    saveFn: vi.fn().mockResolvedValue(true),
    toApiFormat: (row) => row,
    ...overrides,
  };
  return { config, items: new SyncedList<Row, string, Row>(sprintId, config) };
}

const flush = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

describe('SyncedList', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('загружает список спринта при connect', async () => {
    const { config, items } = list(10, { fetchFn: vi.fn().mockResolvedValue([{ id: 'a', v: 1 }]) });
    items.connect();
    await flush();
    expect(items.items).toEqual([{ id: 'a', v: 1 }]);
    expect(config.fetchFn).toHaveBeenCalledWith(10);
  });

  it('save показывает правку сразу и пишет только последнюю после паузы', async () => {
    vi.useFakeTimers();
    const { config, items } = list(1);
    // Промис затёртого сохранения не разрешается (как у хука) — его не ждём.
    items.save({ id: 'x', v: 1 }).catch(() => undefined);
    const last = items.save({ id: 'x', v: 2 });
    expect(items.items).toEqual([{ id: 'x', v: 2 }]);
    expect(config.saveFn).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(100);
    await last;
    expect(config.saveFn).toHaveBeenCalledTimes(1);
    expect(config.saveFn).toHaveBeenCalledWith(1, { id: 'x', v: 2 }, true);
  });

  it('несколько правок уходят одним пакетом', async () => {
    vi.useFakeTimers();
    const batchSaveFn = vi.fn().mockResolvedValue({ count: 2, success: true });
    const { config, items } = list(2, { batchSaveFn });
    items.save({ id: 'a', v: 1 }).catch(() => undefined);
    const last = items.save({ id: 'b', v: 1 });
    await vi.advanceTimersByTimeAsync(100);
    await last;
    expect(batchSaveFn).toHaveBeenCalledTimes(1);
    expect(config.saveFn).not.toHaveBeenCalled();
  });

  it('без спринта ничего не пишет', async () => {
    const { config, items } = list(null);
    await items.save({ id: 'a', v: 1 });
    items.setWithSave([{ id: 'b', v: 1 }]);
    expect(config.saveFn).not.toHaveBeenCalled();
  });

  it('setWithSave пишет только изменившиеся элементы', async () => {
    vi.useFakeTimers();
    const { config, items } = list(3, {
      fetchFn: vi.fn().mockResolvedValue([
        { id: 'a', v: 1 },
        { id: 'b', v: 1 },
      ]),
    });
    items.connect();
    await vi.advanceTimersByTimeAsync(0);
    items.setWithSave((prev) => prev.map((row) => (row.id === 'b' ? { ...row, v: 2 } : row)));
    await vi.advanceTimersByTimeAsync(100);
    expect(config.saveFn).toHaveBeenCalledTimes(1);
    expect(config.saveFn).toHaveBeenCalledWith(3, { id: 'b', v: 2 }, true);
  });

  it('снимок из realtime не затирает ожидающую правку и не возвращает удалённое', async () => {
    vi.useFakeTimers();
    const fetchFn = vi.fn().mockResolvedValue([
      { id: 'a', v: 1 },
      { id: 'b', v: 1 },
    ]);
    const { items } = list(4, { fetchFn });
    items.connect();
    await vi.advanceTimersByTimeAsync(0);
    items.save({ id: 'a', v: 5 }).catch(() => undefined);
    await items.delete('b');
    await items.reloadFromRemote();
    expect(items.items).toEqual([{ id: 'a', v: 5 }]);
  });

  it('patchLocal правит элемент без записи, а ожидающая правка уходит уже с этим полем', async () => {
    vi.useFakeTimers();
    const { config, items } = list(5, { fetchFn: vi.fn().mockResolvedValue([{ id: 'a', v: 1 }]) });
    items.connect();
    await vi.advanceTimersByTimeAsync(0);
    items.patchLocal('a', (row) => ({ ...row, v: 2 }));
    items.patchLocal('missing', (row) => ({ ...row, v: 9 }));
    expect(items.items).toEqual([{ id: 'a', v: 2 }]);
    await vi.advanceTimersByTimeAsync(100);
    expect(config.saveFn).not.toHaveBeenCalled();

    const pendingSave = items.save({ id: 'a', v: 3 });
    items.patchLocal('a', (row) => ({ ...row, v: row.v * 10 }));
    expect(items.items).toEqual([{ id: 'a', v: 30 }]);
    await vi.advanceTimersByTimeAsync(100);
    await pendingSave;
    expect(config.saveFn).toHaveBeenCalledWith(5, { id: 'a', v: 30 }, true);
  });

  it('setLocal меняет список без записи', async () => {
    vi.useFakeTimers();
    const { config, items } = list(5, { fetchFn: vi.fn().mockResolvedValue([{ id: 'a', v: 1 }]) });
    items.connect();
    await vi.advanceTimersByTimeAsync(0);
    items.setLocal((prev) => [...prev.map((row) => ({ ...row, v: 2 })), { id: 'b', v: 1 }]);
    expect(items.items).toEqual([
      { id: 'a', v: 2 },
      { id: 'b', v: 1 },
    ]);
    await vi.advanceTimersByTimeAsync(100);
    expect(config.saveFn).not.toHaveBeenCalled();
  });

  it('повторный connect подхватывает префетч, пришедший позже', async () => {
    const prefetch: { rows?: Row[] } = {};
    const { items } = list(5, {
      fetchFn: vi.fn().mockResolvedValue([]),
      getInitialItems: () => prefetch.rows,
    });
    items.connect();
    await flush();
    prefetch.rows = [{ id: 'late', v: 1 }];
    items.connect();
    expect(items.items).toEqual([{ id: 'late', v: 1 }]);
  });

  it('ждёт общий префетч вместо второго запроса и забирает его снимок', async () => {
    const box: { settled: Row[] | undefined } = { settled: undefined };
    const fetchFn = vi.fn().mockResolvedValue([]);
    const { items } = list(13, {
      fetchFn,
      getInitialItems: () => {
        const taken = box.settled;
        box.settled = undefined;
        return taken;
      },
      loadSharedItems: () => {
        box.settled = [{ id: 'fresh', v: 1 }];
        return Promise.resolve(box.settled);
      },
    });
    items.connect();
    await flush();
    expect(items.items).toEqual([{ id: 'fresh', v: 1 }]);
    // Снимок забран: при возврате на спринт не возьмём его устаревшим.
    expect(box.settled).toBeUndefined();
    expect(fetchFn).not.toHaveBeenCalled();
  });

  it('при недоступном префетче грузит список сам', async () => {
    const fetchFn = vi.fn().mockResolvedValue([{ id: 'direct', v: 1 }]);
    const { items } = list(14, { fetchFn, loadSharedItems: () => Promise.reject(new Error('offline')) });
    items.connect();
    await flush();
    await flush();
    expect(items.items).toEqual([{ id: 'direct', v: 1 }]);
  });
});
