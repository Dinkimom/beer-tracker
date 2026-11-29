import type { Task } from '@/types';

import { describe, expect, it } from 'vitest';

import { computeSprintCompletionScope } from './sprintScoreHelpers';
import { sprintTaskCompletionRulesFromStatuses } from './sprintTaskCompletion';

function task(partial: Partial<Task> & Pick<Task, 'id'>): Task {
  const { id, ...rest } = partial;
  return {
    id,
    link: 'https://t',
    name: 'Task',
    team: 'Web',
    ...rest,
  };
}

const NO_GOALS = new Set<string>();

describe('computeSprintCompletionScope', () => {
  it('does not round fractional points per task (0.4 SP is not 0)', () => {
    const scope = computeSprintCompletionScope(
      [
        task({ id: '1', originalStatus: 'closed', statusTypeKey: 'done', storyPoints: 0.4, testPoints: 0.4 }),
        task({ id: '2', originalStatus: 'closed', statusTypeKey: 'done', storyPoints: 0.4 }),
        task({ id: '3', originalStatus: 'inprogress', storyPoints: 0.4 }),
      ],
      NO_GOALS
    );
    expect(scope.completedSP).toBeCloseTo(0.8, 6);
    expect(scope.totalScopeSP).toBeCloseTo(1.2, 6);
    expect(scope.completedTP).toBeCloseTo(0.4, 6);
  });

  it('excludes sprint goals and QA tasks like the planner tiles', () => {
    const tasks = [
      task({ id: '1', originalStatus: 'closed', statusTypeKey: 'done', storyPoints: 3 }),
      task({ id: 'goal', originalStatus: 'inprogress', storyPoints: 8, type: 'goal' }),
      task({ hideTestPointsByIntegration: true, id: 'qa', originalStatus: 'inprogress', storyPoints: 2, team: 'QA' }),
    ];
    expect(computeSprintCompletionScope(tasks, new Set(['goal']))).toEqual({
      completedSP: 3,
      completedTP: 0,
      totalScopeSP: 3,
      totalScopeTP: 0,
    });
  });

  it('counts SP and TP done for a custom status of type done in the tracker', () => {
    const rules = sprintTaskCompletionRulesFromStatuses('jira-cloud', [{ id: 'customDone', key: 'customDone', statusType: { key: 'done' } }]);
    const scope = computeSprintCompletionScope(
      [
        task({ id: '1', originalStatus: 'customDone', storyPoints: 5, testPoints: 3 }),
        task({ id: '2', originalStatus: 'inprogress', status: 'in-progress', storyPoints: 2, testPoints: 1 }),
      ],
      NO_GOALS,
      rules
    );
    expect(scope).toEqual({ completedSP: 5, completedTP: 3, totalScopeSP: 7, totalScopeTP: 4 });
  });

  it('does not close SP or TP on rc: it is not a status of type done', () => {
    const scope = computeSprintCompletionScope(
      [task({ id: '1', originalStatus: 'rc', statusTypeKey: 'inProgress', storyPoints: 4, testPoints: 2 })],
      NO_GOALS
    );
    expect(scope).toEqual({ completedSP: 0, completedTP: 0, totalScopeSP: 4, totalScopeTP: 2 });
  });
});
