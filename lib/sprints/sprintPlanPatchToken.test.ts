import type { SprintPlanPatchOp } from './sprintPlanPatchTypes';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import {
  signSprintPlanPatchToken,
  verifySprintPlanPatchToken,
} from './sprintPlanPatchToken';

const OPS: SprintPlanPatchOp[] = [
  {
    assigneeId: 'staff:a',
    duration: 1,
    op: 'upsertPosition',
    startDay: 0,
    startPart: 0,
    taskId: 'T-1',
  },
];

describe('sprintPlanPatchToken', () => {
  const prev = process.env.AUTH_SESSION_SECRET;

  beforeEach(() => {
    process.env.AUTH_SESSION_SECRET = 'test-secret-for-plan-patch-hmac-32chars';
  });

  afterEach(() => {
    if (prev === undefined) {
      delete process.env.AUTH_SESSION_SECRET;
    } else {
      process.env.AUTH_SESSION_SECRET = prev;
    }
  });

  it('round-trips a valid token', () => {
    const token = signSprintPlanPatchToken({
      ops: OPS,
      organizationId: 'org-1',
      sprintId: 1152,
      nowSec: 1_700_000_000,
    });
    expect(
      verifySprintPlanPatchToken({
        applyToken: token,
        ops: OPS,
        organizationId: 'org-1',
        sprintId: 1152,
        nowSec: 1_700_000_000,
      })
    ).toEqual({ draftNoteIds: [], ok: true, exp: 1_700_000_000 + 30 * 60 });
  });

  it('rejects expired tokens', () => {
    const token = signSprintPlanPatchToken({
      ops: OPS,
      organizationId: 'org-1',
      sprintId: 1152,
      nowSec: 1_700_000_000,
      ttlSec: 10,
    });
    expect(
      verifySprintPlanPatchToken({
        applyToken: token,
        ops: OPS,
        organizationId: 'org-1',
        sprintId: 1152,
        nowSec: 1_700_000_020,
      })
    ).toMatchObject({ ok: false, error: expect.stringContaining('expired') });
  });

  it('rejects tampered ops', () => {
    const token = signSprintPlanPatchToken({
      ops: OPS,
      organizationId: 'org-1',
      sprintId: 1152,
    });
    const tampered: SprintPlanPatchOp[] = [
      {
        assigneeId: 'staff:a',
        duration: 9,
        op: 'upsertPosition',
        startDay: 0,
        startPart: 0,
        taskId: 'T-1',
      },
    ];
    expect(
      verifySprintPlanPatchToken({
        applyToken: token,
        ops: tampered,
        organizationId: 'org-1',
        sprintId: 1152,
      })
    ).toMatchObject({ ok: false, error: expect.stringContaining('ops hash') });
  });

  it('rejects bad signature', () => {
    const token = signSprintPlanPatchToken({
      ops: OPS,
      organizationId: 'org-1',
      sprintId: 1152,
    });
    const parts = token.split('.');
    parts[2] = 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
    expect(
      verifySprintPlanPatchToken({
        applyToken: parts.join('.'),
        ops: OPS,
        organizationId: 'org-1',
        sprintId: 1152,
      })
    ).toMatchObject({ ok: false, error: expect.stringContaining('signature') });
  });

  it('round-trips draft note ids used for pending createNote', () => {
    const token = signSprintPlanPatchToken({
      draftNoteIds: ['11111111-1111-4111-8111-111111111111'],
      ops: OPS,
      organizationId: 'org-1',
      sprintId: 1152,
      nowSec: 1_700_000_000,
    });
    expect(
      verifySprintPlanPatchToken({
        applyToken: token,
        ops: OPS,
        organizationId: 'org-1',
        sprintId: 1152,
        nowSec: 1_700_000_000,
      })
    ).toEqual({
      draftNoteIds: ['11111111-1111-4111-8111-111111111111'],
      exp: 1_700_000_000 + 30 * 60,
      ok: true,
    });
  });

  it('accepts the same ops with keys in another order (fitted note height appended last)', () => {
    const fitted = [
      {
        assigneeId: '__team__',
        day: 0,
        op: 'createNote',
        part: 0,
        text: 'A',
        width: 2,
        height: 1,
      },
    ] as SprintPlanPatchOp[];
    const parsedOrder = [
      {
        assigneeId: '__team__',
        day: 0,
        height: 1,
        op: 'createNote',
        part: 0,
        text: 'A',
        width: 2,
      },
    ] as SprintPlanPatchOp[];
    const token = signSprintPlanPatchToken({ ops: fitted, organizationId: 'org-1', sprintId: 1152 });
    expect(
      verifySprintPlanPatchToken({ applyToken: token, ops: parsedOrder, organizationId: 'org-1', sprintId: 1152 })
    ).toMatchObject({ ok: true });
  });

  it('still rejects ops without the fitted height and says which ops to pass', () => {
    const fitted = [
      { assigneeId: '__team__', day: 0, op: 'createNote', part: 0, text: 'A', height: 1 },
    ] as SprintPlanPatchOp[];
    const sent = [
      { assigneeId: '__team__', day: 0, op: 'createNote', part: 0, text: 'A' },
    ] as SprintPlanPatchOp[];
    const token = signSprintPlanPatchToken({ ops: fitted, organizationId: 'org-1', sprintId: 1152 });
    expect(
      verifySprintPlanPatchToken({ applyToken: token, ops: sent, organizationId: 'org-1', sprintId: 1152 })
    ).toMatchObject({ ok: false, error: expect.stringContaining('propose_plan_patch result') });
  });
});
