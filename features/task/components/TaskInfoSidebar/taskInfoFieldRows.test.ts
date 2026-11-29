import type { Task } from '@/types';

import { describe, expect, it } from 'vitest';

import {
  buildTaskInfoDetailRows,
  buildTaskInfoTrackerFieldRows,
  formatTaskInfoDate,
  taskInfoTrackerFieldValue,
  type TaskInfoDetailLabels,
} from './taskInfoFieldRows';

const labels: TaskInfoDetailLabels = {
  assignee: 'Assignee',
  deadline: 'Deadline',
  epic: 'Epic',
  mergeRequest: 'Merge request',
  priority: 'Priority',
  productTeam: 'Product team',
  qaEngineer: 'QA engineer',
  resolution: 'Resolution',
  sprint: 'Sprint',
  stage: 'Stage',
  start: 'Start',
  storyPoints: 'Story Points',
  tags: 'Tags',
  team: 'Team',
  testPoints: 'Test Points',
  type: 'Type',
};

const bareTask: Task = { id: 'VER-1', link: '', name: 'Task', team: 'Back' };

function rowIds(task: Task): string[] {
  return buildTaskInfoDetailRows(task, labels, 'en-US').map((row) => row.id);
}

describe('buildTaskInfoDetailRows', () => {
  it('keeps planning fields visible as empty when the task has nothing filled', () => {
    const rows = buildTaskInfoDetailRows(bareTask, labels, 'en-US');
    expect(rows.map((row) => row.id)).toEqual([
      'assignee',
      'qaEngineer',
      'priority',
      'storyPoints',
      'testPoints',
      'deadline',
    ]);
    expect(rows.every((row) => row.value.kind === 'empty')).toBe(true);
  });

  it('hides testing rows when the integration hides test points', () => {
    expect(rowIds({ ...bareTask, hideTestPointsByIntegration: true })).toEqual([
      'assignee',
      'priority',
      'storyPoints',
      'deadline',
    ]);
  });

  it('shows optional built-in fields only when filled', () => {
    const rows = buildTaskInfoDetailRows(
      {
        ...bareTask,
        assignee: 'u1',
        assigneeName: 'Ann Lee',
        deadline: '2026-11-26',
        epic: { display: 'Checkout', id: '10', key: 'VER-10' },
        mergeRequestLink: 'https://git.example.com/mr/1',
        priority: 'major',
        sprints: [{ display: 'Sprint 15', id: '15' }],
        storyPoints: 5,
        trackerTags: ['mobile'],
        type: 'bug',
      },
      labels,
      'en-US'
    );
    const byId = Object.fromEntries(rows.map((row) => [row.id, row.value]));
    expect(byId.assignee).toEqual({ kind: 'users', users: [{ id: 'u1', name: 'Ann Lee' }] });
    expect(byId.priority).toEqual({ kind: 'priority', text: 'major' });
    expect(byId.type).toEqual({ kind: 'type', text: 'bug' });
    expect(byId.storyPoints).toEqual({ kind: 'text', text: '5' });
    expect(byId.deadline).toEqual({ kind: 'text', text: 'Nov 26, 2026' });
    expect(byId.sprint).toEqual({ kind: 'text', text: 'Sprint 15' });
    expect(byId.epic).toEqual({ kind: 'text', text: 'Checkout' });
    expect(byId.tags).toEqual({ kind: 'tags', tags: ['mobile'] });
    expect(byId.mergeRequest).toEqual({ kind: 'link', url: 'https://git.example.com/mr/1' });
    expect(byId.stage).toBeUndefined();
  });

  it('shows Jira labels together with tracker tags and keeps them out of tracker fields', () => {
    const task: Task = { ...bareTask, customFieldValues: { labels: 'aging, mobile' }, trackerTags: ['mobile'] };
    const tags = buildTaskInfoDetailRows(task, labels, 'en-US').find((row) => row.id === 'tags');
    expect(tags?.value).toEqual({ kind: 'tags', tags: ['mobile', 'aging'] });
    expect(buildTaskInfoTrackerFieldRows(task, [{ id: 'labels', name: 'Labels' }], 'en-US')).toEqual([]);
  });

  it('does not repeat the epic when it is the parent shown in breadcrumbs', () => {
    const parent = { display: 'Checkout', id: '10', key: 'VER-10' };
    expect(rowIds({ ...bareTask, epic: parent, parent })).not.toContain('epic');
  });
});

describe('buildTaskInfoTrackerFieldRows', () => {
  const catalog = [
    { id: 'releaseNotes', name: 'Release notes' },
    { id: 'approvers', name: 'Approvers' },
    { id: 'tags', name: 'Tags' },
    { id: 'unfilled', name: 'Unfilled' },
    { id: 'customfield_1' },
  ];

  it('lists filled catalog fields by name and skips unnamed, built-in and empty ones', () => {
    const rows = buildTaskInfoTrackerFieldRows(
      {
        customFieldUsers: { approvers: [{ id: 'u2', name: 'Bob' }] },
        customFieldValues: {
          approvers: 'Bob',
          customfield_1: 'raw',
          notInCatalog: 'hidden',
          releaseNotes: 'Text',
          tags: 'mobile',
        },
      },
      catalog,
      'en-US'
    );
    expect(rows).toEqual([
      { id: 'approvers', label: 'Approvers', value: { kind: 'users', users: [{ id: 'u2', name: 'Bob' }] } },
      { id: 'customfield_1', label: 'customfield_1', value: { kind: 'text', text: 'raw' } },
      { id: 'releaseNotes', label: 'Release notes', value: { kind: 'text', text: 'Text' } },
    ]);
  });

  it('skips Jira service fields: rank, work ratio, development summary, sprint and epic link', () => {
    const rows = buildTaskInfoTrackerFieldRows(
      {
        customFieldValues: {
          customfield_10000: '{}',
          customfield_10014: 'RND-4787',
          customfield_10019: '0|i044y4:',
          customfield_10020: 'RND Team 1 Sprint 36',
          customfield_10050: 'Team 1',
          lastViewed: '2026-11-24T17:12:00.000+0000',
          statusCategory: 'Done',
          workratio: '-1',
        },
      },
      [
        { id: 'customfield_10000', name: 'development', schemaCustom: 'com.atlassian.jira.plugins.jira-development-integration-plugin:devsummarycf' },
        { id: 'customfield_10014', name: 'Epic Link', schemaCustom: 'com.pyxis.greenhopper.jira:gh-epic-link' },
        { id: 'customfield_10019', name: 'Rank', schemaCustom: 'com.pyxis.greenhopper.jira:gh-lexo-rank' },
        { id: 'customfield_10020', name: 'Sprint', schemaCustom: 'com.pyxis.greenhopper.jira:gh-sprint' },
        { id: 'customfield_10050', name: 'Team', schemaCustom: 'com.atlassian.jira.plugin.system.customfieldtypes:select' },
        { id: 'lastViewed', name: 'Last Viewed' },
        { id: 'statusCategory', name: 'Status Category' },
        { id: 'workratio', name: 'Work Ratio' },
      ],
      'en-US'
    );
    expect(rows.map((row) => row.label)).toEqual(['Team']);
  });

  it('skips duplicates of details: estimate fields and the start date of a task that has one', () => {
    const task = {
      customFieldValues: {
        customfield_10015: '2026-11-23',
        customfield_10016: '1.75',
        customfield_10026: '1.5',
        customfield_10090: '3',
        customfield_10091: 'Team 1',
      },
    };
    const jiraCatalog = [
      { id: 'customfield_10015', name: 'Start date' },
      { id: 'customfield_10016', name: 'Story point estimate', schemaCustom: 'com.pyxis.greenhopper.jira:jsw-story-points' },
      { id: 'customfield_10026', name: 'Story Points' },
      { id: 'customfield_10090', name: 'QA estimate' },
      { id: 'customfield_10091', name: 'Team' },
    ];
    const labelsOf = (duplicates?: Parameters<typeof buildTaskInfoTrackerFieldRows>[3]) =>
      buildTaskInfoTrackerFieldRows(task, jiraCatalog, 'en-US', duplicates).map((row) => row.label);

    expect(labelsOf()).toEqual(['QA estimate', 'Start date', 'Team']);
    expect(labelsOf({ estimateFieldIds: ['customfield_10026', 'customfield_10090'], hasStart: true })).toEqual([
      'Team',
    ]);
  });

  it('returns nothing without field values', () => {
    expect(buildTaskInfoTrackerFieldRows({}, catalog, 'en-US')).toEqual([]);
  });
});

describe('taskInfoTrackerFieldValue', () => {
  it('turns a URL into a link and dates into readable text', () => {
    expect(taskInfoTrackerFieldValue(' https://example.com/a ', 'en-US')).toEqual({
      kind: 'link',
      url: 'https://example.com/a',
    });
    expect(taskInfoTrackerFieldValue('2026-10-24', 'en-US')).toEqual({ kind: 'text', text: 'Oct 24, 2026' });
    expect(taskInfoTrackerFieldValue('see https://example.com', 'en-US')).toEqual({
      kind: 'text',
      text: 'see https://example.com',
    });
  });

  it('keeps an unparseable date as is', () => {
    expect(formatTaskInfoDate('2026-99-99', 'en-US')).toBe('2026-99-99');
  });
});
