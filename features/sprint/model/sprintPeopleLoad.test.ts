import type { Developer, Task, TaskPosition } from '@/types';

import { describe, expect, it } from 'vitest';

import { computePeopleLoad, UNASSIGNED_LOAD_KEY } from './sprintPeopleLoad';

const ann: Developer = { id: 'ann', name: 'Ann', role: 'developer' };
const bob: Developer = { id: 'bob', name: 'Bob', role: 'developer' };

function task(id: string, overrides: Partial<Task> = {}): Task {
  return { id, link: `https://t/${id}`, name: id, storyPoints: 3, team: 'Web', ...overrides };
}

function at(taskId: string, assignee: string): [string, TaskPosition] {
  return [taskId, { assignee, duration: 2, startDay: 0, startPart: 0, taskId }];
}

function load(tasks: Task[], positions: Array<[string, TaskPosition]>) {
  return computePeopleLoad({
    developers: [ann, bob],
    positions: new Map(positions),
    tasksMap: new Map(tasks.map((item) => [item.id, item])),
  });
}

describe('computePeopleLoad', () => {
  it('карточка считается тому, в чьей строке стоит, а не исполнителю в трекере', () => {
    const result = load(
      [task('A-1', { assignee: 'ann' }), task('A-2', { assignee: 'ann', storyPoints: 5 })],
      [at('A-1', 'ann'), at('A-2', 'bob')]
    );
    expect(result.people.map((item) => [item.key, item.totals.totalSP])).toEqual([
      ['ann', 3],
      ['bob', 5],
    ]);
    expect([...result.byKey.get('bob')!.taskIds]).toEqual(['A-2']);
  });

  it('человек без карточек остаётся в списке с нулём; незапланированная задача не считается', () => {
    const result = load([task('A-1', { assignee: 'ann' }), task('A-2', { assignee: 'bob' })], [at('A-1', 'ann')]);
    expect(result.people.map((item) => item.totals.totalSP)).toEqual([3, 0]);
    expect(result.unassigned).toBeNull();
  });

  it('карточки вне строк людей собираются отдельно', () => {
    const result = load([task('A-1'), task('A-2')], [at('A-1', '__team__'), at('A-2', 'ann')]);
    expect(result.unassigned?.totals.totalSP).toBe(3);
    expect([...result.byKey.get(UNASSIGNED_LOAD_KEY)!.taskIds]).toEqual(['A-1']);
  });

  it('заметка в объём не входит и карточкой человека не считается', () => {
    const result = load(
      [task('A-1'), task('N-1', { isLocalTask: true, localDraftKind: 'comment', storyPoints: undefined })],
      [at('A-1', 'ann'), at('N-1', 'ann')]
    );
    const annLoad = result.byKey.get('ann')!;
    expect(annLoad.totals.totalSP).toBe(3);
    expect([...annLoad.taskIds]).toEqual(['A-1']);
  });
});
