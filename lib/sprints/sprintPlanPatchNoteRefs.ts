import type { SprintPlanPatchOp } from '@/lib/sprints/sprintPlanPatchTypes';

import { toPlannerCommentTaskId } from '@/lib/planner/plannerCardKind';

/**
 * Локальные ссылки на заметки внутри одного патча: `createNote.ref = "a"`, а `upsertLink`
 * пишет `ref:a` вместо `comment:{id}` — id заметки до propose неизвестен.
 */
const PLAN_PATCH_NOTE_REF_PREFIX = 'ref:';
export const PLAN_PATCH_NOTE_REF_RE = /^[A-Za-z0-9_-]{1,40}$/;

type UpsertLinkOp = Extract<SprintPlanPatchOp, { op: 'upsertLink' }>;

function parseNoteRef(endpoint: string): string | null {
  return endpoint.startsWith(PLAN_PATCH_NOTE_REF_PREFIX)
    ? endpoint.slice(PLAN_PATCH_NOTE_REF_PREFIX.length)
    : null;
}

function linkRefs(op: UpsertLinkOp): string[] {
  return [parseNoteRef(op.fromTaskId), parseNoteRef(op.toTaskId)].filter(
    (ref): ref is string => ref != null
  );
}

/** Ошибки ссылок: повтор `ref`, ссылка на необъявленную или объявленную позже заметку. */
export function findPlanPatchNoteRefErrors(ops: readonly SprintPlanPatchOp[]): string[] {
  const errors: string[] = [];
  const declared = new Set<string>();
  const declaredLater = new Set(
    ops.flatMap((op) => (op.op === 'createNote' && op.ref ? [op.ref] : []))
  );
  ops.forEach((op, index) => {
    if (op.op === 'createNote' && op.ref) {
      if (declared.has(op.ref)) {
        errors.push(`ops[${index}] createNote: ref "${op.ref}" is already used in this patch`);
      }
      declared.add(op.ref);
      return;
    }
    if (op.op !== 'upsertLink') {
      return;
    }
    for (const ref of linkRefs(op)) {
      if (declared.has(ref)) {
        continue;
      }
      errors.push(
        declaredLater.has(ref)
          ? `ops[${index}] upsertLink: ref:${ref} is created later in the patch — put the createNote before the link`
          : `ops[${index}] upsertLink: ref:${ref} matches no createNote.ref in this patch`
      );
    }
  });
  return errors;
}

/** `ref:a` → `comment:{id}` по заметкам, уже созданным в этом патче. */
export function resolvePlanPatchLinkNoteRefs(
  op: UpsertLinkOp,
  noteIdsByRef: ReadonlyMap<string, string>
): UpsertLinkOp {
  const resolve = (endpoint: string): string => {
    const ref = parseNoteRef(endpoint);
    if (ref == null) {
      return endpoint;
    }
    const noteId = noteIdsByRef.get(ref);
    if (!noteId) {
      throw new Error(`ref:${ref} has no created note in this patch`);
    }
    return toPlannerCommentTaskId(noteId);
  };
  const fromTaskId = resolve(op.fromTaskId);
  const toTaskId = resolve(op.toTaskId);
  return fromTaskId === op.fromTaskId && toTaskId === op.toTaskId
    ? op
    : { ...op, fromTaskId, toTaskId };
}

/** `{ref: noteId}` для ответа propose: черновые заметки идут в порядке createNote. */
export function mapPlanPatchNoteRefsToIds(
  ops: readonly SprintPlanPatchOp[],
  draftNoteIds: readonly string[]
): Record<string, string> {
  const refs: Record<string, string> = {};
  let cursor = 0;
  for (const op of ops) {
    if (op.op !== 'createNote') {
      continue;
    }
    const noteId = draftNoteIds[cursor];
    cursor += 1;
    if (op.ref && noteId) {
      refs[op.ref] = noteId;
    }
  }
  return refs;
}

/** Поле `noteRefs` ответа propose — только когда патч называет заметки и черновики записаны. */
export function planPatchNoteRefsField(
  ops: readonly SprintPlanPatchOp[],
  draftNoteIds: readonly string[]
): { noteRefs?: Record<string, string> } {
  const noteRefs = mapPlanPatchNoteRefsToIds(ops, draftNoteIds);
  return Object.keys(noteRefs).length > 0 ? { noteRefs } : {};
}
