import { describe, expect, it } from 'vitest';

import { defaultTaskCardSlotLayout } from '@/lib/taskCard/taskCardSlots';

import { resolveSwimlaneTaskCardSlots } from './resolveSwimlaneTaskCardSlots';

const base = {
  displayDuration: 6,
  hasAssignee: true,
  hasEstimate: true,
  hasKey: true,
  hideParent: true,
  layout: defaultTaskCardSlotLayout('swimlane'),
  task: { originalStatus: 'open', type: 'task' },
};

const fields = (items: ReadonlyArray<{ field: string }>) => items.map((item) => item.field);

describe('resolveSwimlaneTaskCardSlots — исполнитель в режиме «по фичам»', () => {
  it('по умолчанию исполнитель стоит в правой группе подвала', () => {
    const slots = resolveSwimlaneTaskCardSlots(base);
    expect(fields(slots.footerEnd)).toContain('assignee');
    expect(fields(slots.footer)).not.toContain('assignee');
  });

  it('assigneeNextToStatus переносит его в левую группу, за остальные поля', () => {
    const slots = resolveSwimlaneTaskCardSlots({ ...base, assigneeNextToStatus: true });
    expect(fields(slots.footerEnd)).not.toContain('assignee');
    expect(fields(slots.footer).at(-1)).toBe('assignee');
  });

  it('без исполнителя раскладка не меняется', () => {
    const plain = resolveSwimlaneTaskCardSlots({ ...base, hasAssignee: false });
    const moved = resolveSwimlaneTaskCardSlots({ ...base, assigneeNextToStatus: true, hasAssignee: false });
    expect(moved).toEqual(plain);
  });
});
