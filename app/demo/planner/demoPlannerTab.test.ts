import { describe, expect, it } from 'vitest';

import { searchWithSprintTab, sprintTabFromSearch } from './demoPlannerTab';

describe('sprintTabFromSearch', () => {
  it('читает вкладку из адреса', () => {
    expect(sprintTabFromSearch('?tab=metrics')).toBe('metrics');
    expect(sprintTabFromSearch('?fixture=stress&tab=quarter')).toBe('quarter');
  });

  it('без параметра и с незнакомым значением открывает доску', () => {
    expect(sprintTabFromSearch('')).toBe('board');
    expect(sprintTabFromSearch('?tab=settings')).toBe('board');
  });
});

describe('searchWithSprintTab', () => {
  it('пишет вкладку и сохраняет остальные параметры', () => {
    expect(searchWithSprintTab('?fixture=stress&tracker=otorva', 'retro')).toBe(
      '?fixture=stress&tracker=otorva&tab=retro'
    );
    expect(searchWithSprintTab('?tab=retro', 'backlog')).toBe('?tab=backlog');
  });

  it('доску в адрес не пишет', () => {
    expect(searchWithSprintTab('?fixture=stress&tab=retro', 'board')).toBe('?fixture=stress');
    expect(searchWithSprintTab('?tab=retro', 'board')).toBe('');
  });
});
