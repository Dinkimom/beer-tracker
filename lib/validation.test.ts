import { describe, expect, it } from 'vitest';

import { MAX_PLANNER_DAY_INDEX, MAX_PLANNER_DURATION_PARTS } from '@/constants';
import { CommentSchema, TaskPositionSchema, validateRequest } from '@/lib/validation';

describe('TaskPositionSchema', () => {
  const base = {
    assigneeId: 'user-1',
    duration: 3,
    startDay: 0,
    startPart: 0,
    taskId: 'RND-1',
  };

  it('accepts day indices beyond the legacy 10-day sprint (0–9)', () => {
    const result = validateRequest(TaskPositionSchema, {
      ...base,
      plannedStartDay: 14,
      startDay: 14,
    });
    expect(result.success).toBe(true);
  });

  it('accepts max planner day index and duration parts', () => {
    const result = validateRequest(TaskPositionSchema, {
      ...base,
      duration: MAX_PLANNER_DURATION_PARTS,
      plannedDuration: MAX_PLANNER_DURATION_PARTS,
      plannedStartDay: MAX_PLANNER_DAY_INDEX,
      startDay: MAX_PLANNER_DAY_INDEX,
    });
    expect(result.success).toBe(true);
  });

  it('rejects day index above MAX_PLANNER_DAY_INDEX', () => {
    const result = validateRequest(TaskPositionSchema, {
      ...base,
      startDay: MAX_PLANNER_DAY_INDEX + 1,
    });
    expect(result.success).toBe(false);
  });

  it.each(['comment:11111111-1111-4111-8111-111111111111', 'local-task-1', 'local-image:1'])(
    'rejects planner annotation / draft id %s',
    (taskId) => {
      expect(validateRequest(TaskPositionSchema, { ...base, taskId }).success).toBe(false);
    }
  );
});

describe('CommentSchema video cards', () => {
  const base = { assigneeId: 'dev-1', height: 2, kind: 'image' as const, text: '', width: 2 };

  it('accepts a photo card with a supported video link instead of a file', () => {
    expect(CommentSchema.safeParse({ ...base, videoUrl: 'https://youtu.be/dQw4w9WgXcQ' }).success).toBe(true);
  });

  it('rejects an image card without a file or a video link', () => {
    expect(CommentSchema.safeParse(base).success).toBe(false);
  });

  it('rejects an unsupported link and a video link on a text note', () => {
    expect(CommentSchema.safeParse({ ...base, videoUrl: 'https://example.com/page' }).success).toBe(false);
    expect(
      CommentSchema.safeParse({ ...base, kind: 'text', text: 'note', videoUrl: 'https://youtu.be/dQw4w9WgXcQ' }).success
    ).toBe(false);
  });
});
