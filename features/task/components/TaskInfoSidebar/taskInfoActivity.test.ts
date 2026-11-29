import type { IssueChangelogWithComments } from '@/types/tracker';

import { describe, expect, it } from 'vitest';

import { buildTaskInfoActivity } from './taskInfoActivity';

const data = {
  changelog: [
    {
      createdBy: { display: 'Ann', id: 'u1' },
      fields: [
        {
          field: { display: 'Status', id: 'status' },
          from: { display: 'Open', id: '1', key: 'open' },
          to: { display: 'In progress', id: '2', key: 'inProgress' },
        },
        { field: { display: 'Story Points', id: 'storyPoints' }, from: null, to: 5 },
        { field: { display: 'Same', id: 'same' }, from: 'x', to: 'x' },
      ],
      id: 'c1',
      type: 'IssueUpdated',
      updatedAt: '2026-10-14T10:00:00.000Z',
    },
    { fields: [], id: 'c2', type: 'IssueUpdated', updatedAt: '2026-10-15T10:00:00.000Z' },
  ],
  comments: [
    {
      createdAt: '2026-10-15T09:00:00.000Z',
      createdBy: { display: 'Bob', id: 'u2' },
      id: 7,
      text: ' Looks good ',
      updatedAt: '2026-10-15T09:00:00.000Z',
    },
    {
      createdAt: '2026-10-13T09:00:00.000Z',
      createdBy: { display: '', id: '' },
      id: 8,
      text: 'First',
      updatedAt: '2026-10-13T09:00:00.000Z',
    },
  ],
} as unknown as IssueChangelogWithComments;

describe('buildTaskInfoActivity', () => {
  it('merges comments and field changes, newest first, and drops empty changes', () => {
    const items = buildTaskInfoActivity(data, 'all', 'Unknown');
    expect(items.map((item) => item.id)).toEqual([
      'comment-7-2026-10-15T09:00:00.000Z',
      'change-c1',
      'comment-8-2026-10-13T09:00:00.000Z',
    ]);
    expect(items[0]).toMatchObject({ author: { id: 'u2', name: 'Bob' }, kind: 'comment', text: 'Looks good' });
    expect(items[1]).toMatchObject({
      author: { id: 'u1', name: 'Ann' },
      changes: [
        { field: 'Status', from: 'Open', to: 'In progress' },
        { field: 'Story Points', from: '', to: '5' },
      ],
    });
    expect(items[2]).toMatchObject({ author: { id: '', name: 'Unknown' } });
  });

  it('filters by tab', () => {
    expect(buildTaskInfoActivity(data, 'comments', 'Unknown').map((item) => item.kind)).toEqual([
      'comment',
      'comment',
    ]);
    expect(buildTaskInfoActivity(data, 'history', 'Unknown').map((item) => item.kind)).toEqual(['change']);
  });
});
