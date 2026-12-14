import type { PlanPatchPositionPreview } from '@/lib/sprints/sprintPlanPatchPositionPreview';
import type { InternalAxiosRequestConfig } from 'axios';

import { beforeEach, describe, expect, it } from 'vitest';

import { applyDemoAgentDraft, demoAgentDraftVariantFromSearch } from './demoFixtureAgentDraft';
import { handleDemoFixtureRequest } from './demoFixtureRouter';
import { createDemoFixtureSeed } from './demoFixtureSeed';
import { getDemoFixtureStore, resetDemoFixtureStore } from './demoFixtureStore';
import { DEMO_DEV_ALICE, DEMO_SPRINT_ID, DEMO_SPRINT_NEXT_ID } from './demoIds';

/** Спринт демо — 9 рабочих дней по три слота. */
const SPRINT_PARTS = 27;

function cfg(method: string, url: string, extras?: Partial<InternalAxiosRequestConfig>): InternalAxiosRequestConfig {
  return { baseURL: '/api/demo', headers: {} as InternalAxiosRequestConfig['headers'], method, url, ...extras };
}

function request<T>(method: string, url: string, extras?: Partial<InternalAxiosRequestConfig>): T {
  return handleDemoFixtureRequest(cfg(method, url, extras)).data as T;
}

function previews(): PlanPatchPositionPreview[] {
  return request<{ planPatchPreviews: PlanPatchPositionPreview[] }>('get', `/sprints/${DEMO_SPRINT_ID}/positions`)
    .planPatchPreviews;
}

describe('demoAgentDraftVariantFromSearch', () => {
  it('reads the agent draft variant from the page address', () => {
    expect(demoAgentDraftVariantFromSearch('?agent=dense&fixture=stress')).toBe('dense');
    expect(demoAgentDraftVariantFromSearch('?agent=draft')).toBe('draft');
    expect(demoAgentDraftVariantFromSearch('?agent=yes')).toBeNull();
    expect(demoAgentDraftVariantFromSearch('')).toBeNull();
  });
});

describe('applyDemoAgentDraft', () => {
  it('leaves the seed without an agent when no variant is asked for', () => {
    expect(applyDemoAgentDraft(createDemoFixtureSeed(), null).agentDraft).toBeNull();
  });

  it.each(['draft', 'dense'] as const)('keeps every card of the %s draft inside the sprint', (variant) => {
    const state = applyDemoAgentDraft(createDemoFixtureSeed(), variant);
    const known = new Set([...state.tasks, ...state.backlogTasks].map((task) => task.id));
    for (const position of state.positions) {
      expect(position.start_day * 3 + position.duration, position.task_id).toBeLessThanOrEqual(SPRINT_PARTS);
    }
    for (const preview of state.agentDraft?.positionPreviews ?? []) {
      expect(known.has(preview.taskId), preview.taskId).toBe(true);
      expect(preview.startDay * 3 + preview.duration, preview.taskId).toBeLessThanOrEqual(SPRINT_PARTS);
    }
  });

  it('makes the dense draft touch most of the board', () => {
    const state = applyDemoAgentDraft(createDemoFixtureSeed(), 'dense');
    expect(state.agentDraft?.positionPreviews.length).toBeGreaterThanOrEqual(15);
    expect(state.comments.filter((comment) => comment.pending_approval).length).toBe(3);
    expect(state.agentDraft?.goalPreviews.map((preview) => preview.action).sort()).toEqual(['create', 'delete', 'update']);
  });
});

describe('agent draft in the demo router', () => {
  beforeEach(() => {
    resetDemoFixtureStore();
    applyDemoAgentDraft(getDemoFixtureStore(), 'dense');
  });

  it('answers without an agent when the draft is not asked for', () => {
    resetDemoFixtureStore();
    expect(previews()).toEqual([]);
    expect(request('get', `/sprints/${DEMO_SPRINT_ID}/agent-sessions`)).toEqual({ draftSessionId: null, sessions: [] });
  });

  it('moves the card when one preview is approved and keeps the rest', () => {
    const before = previews().length;
    request('post', `/sprints/${DEMO_SPRINT_ID}/plan-patch-previews`, { data: { taskId: 'DEMO-124' } });
    expect(previews()).toHaveLength(before - 1);
    expect(getDemoFixtureStore().positions.find((position) => position.task_id === 'DEMO-124')).toMatchObject({
      assignee_id: DEMO_DEV_ALICE,
      start_day: 4,
    });
  });

  it('takes the card off the board and moves the issue on a sprint move', () => {
    request('post', `/sprints/${DEMO_SPRINT_ID}/plan-patch-previews`, { data: { taskId: 'DEMO-123' } });
    const store = getDemoFixtureStore();
    expect(store.positions.some((position) => position.task_id === 'DEMO-123')).toBe(false);
    expect(store.nextSprintTasks.map((task) => task.id)).toContain('DEMO-123');
    expect(DEMO_SPRINT_NEXT_ID).not.toBe(DEMO_SPRINT_ID);
  });

  it('pulls a backlog issue into the sprint when its placement is approved', () => {
    request('post', `/sprints/${DEMO_SPRINT_ID}/plan-patch-previews`, { data: { taskId: 'DEMO-201' } });
    const store = getDemoFixtureStore();
    expect(store.tasks.map((task) => task.id)).toContain('DEMO-201');
    expect(store.backlogTasks.map((task) => task.id)).not.toContain('DEMO-201');
  });

  it('drops every preview on reject without touching the board', () => {
    const positions = JSON.stringify(getDemoFixtureStore().positions);
    request('delete', `/sprints/${DEMO_SPRINT_ID}/plan-patch-previews`);
    expect(previews()).toEqual([]);
    expect(JSON.stringify(getDemoFixtureStore().positions)).toBe(positions);
  });

  it('keeps a dragged preview as a proposal at its new place', () => {
    request('patch', `/sprints/${DEMO_SPRINT_ID}/plan-patch-previews`, {
      data: { assigneeId: DEMO_DEV_ALICE, changes: ['schedule'], duration: 6, startDay: 2, startPart: 0, taskId: 'DEMO-124' },
    });
    expect(previews().find((preview) => preview.taskId === 'DEMO-124')).toMatchObject({ remove: false, startDay: 2 });
  });

  it('applies goal previews: text change, removal and a new goal', () => {
    request('post', `/sprints/${DEMO_SPRINT_ID}/plan-patch-goal-previews`);
    const goals = request<{ checklistItems: Array<{ id: string; text: string }>; goalPreviews?: unknown[] }>(
      'get',
      '/sprint-goals',
      { params: { goalType: 'delivery', sprintId: DEMO_SPRINT_ID } }
    );
    expect(goals.goalPreviews).toBeUndefined();
    expect(goals.checklistItems.map((item) => item.id)).toEqual(['goal-del-1', 'goal-del-2', 'demo-agent-goal-1']);
    expect(goals.checklistItems[0]?.text).toBe('Checkout MVP behind flag for 10% of traffic');
  });

  it('approves draft notes: a new note stays, a replacement edits or removes the original', () => {
    request('post', `/sprints/${DEMO_SPRINT_ID}/comments/pending`);
    const comments = getDemoFixtureStore().comments;
    expect(comments.some((comment) => comment.pending_approval)).toBe(false);
    expect(comments.map((comment) => comment.id).sort()).toEqual(['demo-agent-note-1', 'demo-note-2']);
    expect(comments.find((comment) => comment.id === 'demo-note-2')?.text).toContain('approved by legal');
  });

  it('keeps the draft session until every item is decided', () => {
    const sessions = () =>
      request<{ agentAvailable: boolean; draftSessionId: string | null; sessions: unknown[] }>(
        'get',
        `/sprints/${DEMO_SPRINT_ID}/agent-sessions`
      );
    expect(sessions()).toMatchObject({ agentAvailable: true });
    expect(sessions().draftSessionId).not.toBeNull();
    request('delete', `/sprints/${DEMO_SPRINT_ID}/plan-patch-previews`);
    request('delete', `/sprints/${DEMO_SPRINT_ID}/plan-patch-goal-previews`);
    request('delete', `/sprints/${DEMO_SPRINT_ID}/comments/pending`);
    expect(sessions().draftSessionId).toBeNull();
    expect(sessions().sessions).toHaveLength(1);
  });

  it('queues a new request for the agent and takes a reply in the session', () => {
    const created = request<{ session: { id: string; status: string } }>('post', `/sprints/${DEMO_SPRINT_ID}/agent-sessions`, {
      data: { text: 'Take one task off John' },
    }).session;
    expect(created.status).toBe('waiting_agent');
    const replied = request<{ session: { messages: Array<{ kind: string; text: string }> } }>(
      'post',
      `/agent-sessions/${created.id}/messages`,
      { data: { kind: 'message', text: 'And keep the Apple Pay button' } }
    ).session;
    expect(replied.messages.map((message) => message.kind)).toEqual(['request', 'message']);
  });
});
