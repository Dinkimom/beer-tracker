import { describe, expect, it } from 'vitest';

import { buildTaskInfoLinkGroups } from './taskInfoLinks';

const translate = (key: string) => `t:${key.split('.').pop()}`;

describe('buildTaskInfoLinkGroups', () => {
  it('groups linked issues by relationship as seen from the open task', () => {
    const groups = buildTaskInfoLinkGroups(
      [
        { direction: 'outward', fromIssueKey: 'A-1', id: '1', relationship: 'blocks', toIssueKey: 'A-2' },
        {
          direction: 'outward',
          fromIssueKey: 'A-1',
          id: '2',
          linkedStatus: 'Open',
          linkedSummary: 'Third',
          relationship: 'blocks',
          toIssueKey: 'A-3',
        },
        { direction: 'inward', fromIssueKey: 'A-1', id: '3', relationship: 'blocked_by', toIssueKey: 'A-4' },
      ],
      'A-1',
      translate,
      'Linked'
    );
    expect(groups).toEqual([
      {
        caption: 't:blocks',
        issues: [
          { id: '1', key: 'A-2', status: undefined, summary: undefined },
          { id: '2', key: 'A-3', status: 'Open', summary: 'Third' },
        ],
      },
      { caption: 't:blockedBy', issues: [{ id: '3', key: 'A-4', status: undefined, summary: undefined }] },
    ]);
  });

  it('prefers the tracker phrase and falls back when the link has no type', () => {
    const groups = buildTaskInfoLinkGroups(
      [
        {
          direction: 'outward',
          fromIssueKey: 'A-1',
          id: '1',
          relationship: null,
          relationshipLabel: 'has to be done after',
          toIssueKey: 'A-2',
        },
        { direction: 'outward', fromIssueKey: 'A-1', id: '2', relationship: null, toIssueKey: 'A-3' },
        { direction: 'outward', fromIssueKey: 'A-1', id: '3', relationship: 'relates', toIssueKey: 'A-1' },
      ],
      'A-1',
      translate,
      'Linked'
    );
    expect(groups.map((group) => [group.caption, group.issues.map((issue) => issue.key)])).toEqual([
      ['has to be done after', ['A-2']],
      ['Linked', ['A-3']],
    ]);
  });
});
