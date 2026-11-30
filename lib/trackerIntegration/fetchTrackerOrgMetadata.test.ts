import type { AxiosInstance } from 'axios';

import { describe, expect, it, vi } from 'vitest';

import {
  fetchTrackerFieldEnumValues,
  fetchTrackerOrganizationFields,
  fetchTrackerOrganizationStatuses,
} from './fetchTrackerOrgMetadata';

/** Запросы Яндекс Трекера идут на абсолютный адрес: встроенный трекер туда ходить не должен. */
function otorvaApi() {
  const get = vi.fn((url: string) => {
    if (url === '/workflows') {
      return Promise.resolve({ data: [{ id: 'w1' }, { id: 'w2' }] });
    }
    const statuses = [
      { category: 'todo', id: `${url}-1`, name: 'Беклог', sort_order: 1 },
      { category: 'done', id: `${url}-2`, name: 'Закрыт', sort_order: 2 },
    ];
    return Promise.resolve({ data: { statuses, task_type_id: 't' } });
  });
  return { api: { get } as unknown as AxiosInstance, get };
}

describe('метаданные встроенного трекера', () => {
  it('поля — фиксированный набор без запросов', async () => {
    const { api, get } = otorvaApi();
    const fields = await fetchTrackerOrganizationFields(api, 'otorva');
    expect(fields.map((f) => f.id)).toEqual(['assignee', 'storyPoints', 'testPoints', 'start', 'deadline']);
    expect(get).not.toHaveBeenCalled();
  });

  it('статусы — из воркфлоу otorva, по одному на название', async () => {
    const { api, get } = otorvaApi();
    const statuses = await fetchTrackerOrganizationStatuses(api, 'otorva');
    expect(statuses.map((s) => [s.key, s.display, s.statusType?.key])).toEqual([
      ['беклог', 'Беклог', 'new'],
      ['закрыт', 'Закрыт', 'done'],
    ]);
    for (const [url] of get.mock.calls) {
      expect(url.startsWith('/')).toBe(true);
    }
  });

  it('значений полей-списков нет', async () => {
    const { api, get } = otorvaApi();
    expect(await fetchTrackerFieldEnumValues(api, 'otorva', 'storyPoints')).toEqual([]);
    expect(get).not.toHaveBeenCalled();
  });
});
