import type { SprintPlanPatchOp } from './sprintPlanPatchTypes';

import { describe, expect, it } from 'vitest';

import {
  findPlanPatchNoteRefErrors,
  mapPlanPatchNoteRefsToIds,
  resolvePlanPatchLinkNoteRefs,
} from './sprintPlanPatchNoteRefs';

const note = (ref?: string): SprintPlanPatchOp => ({
  assigneeId: '__team__',
  day: 0,
  op: 'createNote',
  part: 0,
  ...(ref ? { ref } : {}),
  text: 'x',
});
const link = (fromTaskId: string, toTaskId: string): Extract<SprintPlanPatchOp, { op: 'upsertLink' }> => ({
  fromTaskId,
  id: 'l-1',
  op: 'upsertLink',
  toTaskId,
});

describe('findPlanPatchNoteRefErrors', () => {
  it('accepts links to notes declared earlier and plain endpoints', () => {
    expect(findPlanPatchNoteRefErrors([note('a'), note('b'), link('ref:a', 'ref:b'), link('BT-1', 'ref:a')])).toEqual([]);
  });

  it('rejects a duplicate ref', () => {
    expect(findPlanPatchNoteRefErrors([note('a'), note('a')])).toEqual([
      'ops[1] createNote: ref "a" is already used in this patch',
    ]);
  });

  it('rejects a ref created later and an unknown ref, saying which', () => {
    const errors = findPlanPatchNoteRefErrors([link('ref:a', 'ref:z'), note('a')]);
    expect(errors).toEqual([
      'ops[0] upsertLink: ref:a is created later in the patch — put the createNote before the link',
      'ops[0] upsertLink: ref:z matches no createNote.ref in this patch',
    ]);
  });
});

describe('resolvePlanPatchLinkNoteRefs', () => {
  it('rewrites refs to comment card ids and keeps other endpoints', () => {
    expect(resolvePlanPatchLinkNoteRefs(link('ref:a', 'BT-1'), new Map([['a', 'n-1']]))).toMatchObject({
      fromTaskId: 'comment:n-1',
      toTaskId: 'BT-1',
    });
  });

  it('returns the same op when there are no refs', () => {
    const op = link('BT-1', 'comment:n-1');
    expect(resolvePlanPatchLinkNoteRefs(op, new Map())).toBe(op);
  });

  it('throws when the ref note was not created (its createNote failed)', () => {
    expect(() => resolvePlanPatchLinkNoteRefs(link('ref:a', 'BT-1'), new Map())).toThrow('ref:a');
  });
});

describe('mapPlanPatchNoteRefsToIds', () => {
  it('pairs draft note ids with createNote ops in order, skipping unnamed notes', () => {
    expect(mapPlanPatchNoteRefsToIds([note('a'), note(), link('ref:a', 'BT-1'), note('b')], ['n-1', 'n-2', 'n-3'])).toEqual({
      a: 'n-1',
      b: 'n-3',
    });
  });

  it('is empty for a dry-run propose without drafts', () => {
    expect(mapPlanPatchNoteRefsToIds([note('a')], [])).toEqual({});
  });
});
