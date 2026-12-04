import { describe, expect, it } from 'vitest';

import { applyDemoLoadVariant, LOAD_PEOPLE } from './demoFixtureLoad';
import { createDemoFixtureSeed } from './demoFixtureSeed';

describe('applyDemoLoadVariant', () => {
  const base = createDemoFixtureSeed();
  const load = applyDemoLoadVariant(createDemoFixtureSeed());

  it('добавляет людей, по восемь карточек на доске у каждого', () => {
    expect(load.developers.length).toBe(base.developers.length + LOAD_PEOPLE);
    expect(load.positions.length).toBe(base.positions.length + LOAD_PEOPLE * 8);
  });

  it('связи и позиции ссылаются на существующие задачи и людей', () => {
    const tasks = new Set(load.tasks.map((task) => task.id));
    const people = new Set(load.developers.map((person) => person.id));
    for (const link of load.links) {
      expect(tasks.has(link.from_task_id) && tasks.has(link.to_task_id)).toBe(true);
    }
    for (const row of load.positions) {
      expect(tasks.has(row.task_id) && people.has(row.assignee_id)).toBe(true);
    }
    expect(load.links.length - base.links.length).toBe(LOAD_PEOPLE * 6 + LOAD_PEOPLE - 1);
  });

  it('карточки помещаются в спринт: 10 дней по 3 части', () => {
    for (const row of load.positions.slice(base.positions.length)) {
      expect(row.start_day * 3 + row.start_part + row.duration).toBeLessThanOrEqual(30);
    }
  });
});
