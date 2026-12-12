import type { SprintPlanPatchOp } from '@/lib/sprints/sprintPlanPatchTypes';

import { ZodError, z } from 'zod';

import { MAX_PLANNER_DAY_INDEX, MAX_PLANNER_DURATION_PARTS, MAX_PLANNER_PART_INDEX } from '@/constants';
import { PLANNER_COMMENT_TEXT_MAX_LENGTH } from '@/lib/comments/excalidrawCommentPayload';
import { STICKY_NOTE_COLORS } from '@/lib/comments/stickyNoteColor';
import { PLANNER_NOTE_TEXT_FORMAT_DESCRIPTION } from '@/lib/comments/stickyNoteInlineFormat';
import { SprintGoalPlanRowSchema } from '@/lib/sprintGoals/sprintGoalPlanRow';
import { findPlanPatchNoteRefErrors, PLAN_PATCH_NOTE_REF_RE } from '@/lib/sprints/sprintPlanPatchNoteRefs';

/** Полная пересборка спринта (карточки + переносы + заметки) — одним черновиком: у спринта он один. */
const MAX_OPS = 120;

const SegmentSchema = z.object({
  duration: z
    .number()
    .int()
    .positive()
    .max(MAX_PLANNER_DURATION_PARTS)
    .describe('Length of this segment in parts'),
  startDay: z.number().int().min(0).max(MAX_PLANNER_DAY_INDEX).describe('Working-day index of segment start'),
  startPart: z
    .number()
    .int()
    .min(0)
    .max(MAX_PLANNER_PART_INDEX)
    .describe('Part index within the day (0 .. partsPerDay-1)'),
});

const NoteParentSchema = z.object({
  display: z.string().trim().min(1).max(500),
  id: z.string().trim().min(1).max(255),
  key: z.string().trim().min(1).max(255),
  self: z.string().trim().max(2000).optional(),
});

const UpsertPositionSchema = z.object({
  assigneeId: z.string().min(1).max(255),
  duration: z
    .number()
    .int()
    .positive()
    .max(MAX_PLANNER_DURATION_PARTS)
    .describe('Envelope duration in parts; must equal sum(segments[].duration) when segments is set'),
  isQa: z.boolean().optional(),
  op: z.literal('upsertPosition'),
  segments: z
    .array(SegmentSchema)
    .max(100)
    .optional()
    .describe(
      'Split the task into non-contiguous bars. Omit to leave existing segments unchanged; [] clears the split. When set, startDay/startPart must match segments[0] and duration must equal the sum of segment durations.'
    ),
  startDay: z
    .number()
    .int()
    .min(0)
    .max(MAX_PLANNER_DAY_INDEX)
    .describe('Envelope start day; must match segments[0].startDay when segments is set'),
  startPart: z
    .number()
    .int()
    .min(0)
    .max(MAX_PLANNER_PART_INDEX)
    .describe('Envelope start part; must match segments[0].startPart when segments is set'),
  syncToTracker: z
    .boolean()
    .optional()
    .describe(
      'When true, also add the issue to the tracker sprint and assign it (Beer Tracker position is always written). Use for tasks not yet on the tracker sprint board — propose warns issue_not_in_sprint without this flag. Safe to combine with segments: one upsert places an already-split task and adds it to the sprint.'
    ),
  taskId: z.string().min(1).max(255),
});

const DeletePositionSchema = z.object({
  moveToSprintId: z
    .number()
    .int()
    .positive()
    .optional()
    .describe(
      'Move the issue to this tracker sprint (e.g. carry unfinished work to the next sprint). After apply the issue is added to that sprint in the tracker and its card and links leave this board. Without it, only the card is removed and the issue stays in this sprint. Works for unplannedTasks too (no card). One op per task, up to 50 per patch.'
    ),
  op: z.literal('deletePosition'),
  taskId: z.string().min(1).max(255),
});

const NOTE_WIDTH_DESCRIPTION =
  'Card length on the timeline in parts from (day, part), 1..60 (default 2). Values > 60 are legacy px (/100).';
const NOTE_HEIGHT_DESCRIPTION =
  'Card height in swimlane rows, 1 = one task card. Omit it: the server fits the height to the text (on createNote, and on updateNote that changes text or width). ' +
  'Fit formula, about 6.4px per char of 12px handwriting: text width W = width/partsPerDay·144 − 58 px; ' +
  'plain text wraps by words into lines of 16.5px (line breaks collapse into spaces); ' +
  'with markdown (- [ ], -, #) each line is 4px + 18px per wrapped line, an empty line 6px, # heading 8px + 20px per line; ' +
  'height = ceil((textPx + 24) / 66), 1..10. Pass height only to make a card deliberately taller than its text.';

const CreateNoteSchema = z.object({
  assigneeId: z.string().min(1).max(255),
  color: z.enum(STICKY_NOTE_COLORS).optional().describe('Sticky color (default yellow)'),
  day: z.number().int().min(0).max(MAX_PLANNER_DAY_INDEX),
  height: z.number().int().min(1).max(10).optional().describe(NOTE_HEIGHT_DESCRIPTION),
  op: z.literal('createNote'),
  parent: NoteParentSchema.nullable().optional(),
  part: z.number().int().min(0).max(MAX_PLANNER_PART_INDEX),
  ref: z
    .string()
    .regex(PLAN_PATCH_NOTE_REF_RE)
    .optional()
    .describe(
      'Local name of this note within the patch (letters, digits, _ -; unique per patch). A later upsertLink in the same patch can use ref:<name> as fromTaskId/toTaskId, so notes and their arrows go in one patch. The propose result maps names to note ids in noteRefs.'
    ),
  text: z.string().min(1).max(PLANNER_COMMENT_TEXT_MAX_LENGTH).describe(PLANNER_NOTE_TEXT_FORMAT_DESCRIPTION),
  width: z.number().int().positive().max(2000).optional().describe(NOTE_WIDTH_DESCRIPTION),
});

const UpdateNoteSchema = z.object({
  assigneeId: z.string().min(1).max(255).optional(),
  color: z.enum(STICKY_NOTE_COLORS).optional(),
  commentId: z.string().uuid(),
  day: z.number().int().min(0).max(MAX_PLANNER_DAY_INDEX).nullable().optional(),
  height: z.number().int().min(1).max(10).optional().describe(NOTE_HEIGHT_DESCRIPTION),
  ifVersion: z.number().int().positive().optional(),
  op: z.literal('updateNote'),
  parent: NoteParentSchema.nullable().optional(),
  part: z.number().int().min(0).max(MAX_PLANNER_PART_INDEX).nullable().optional(),
  text: z
    .string()
    .min(1)
    .max(PLANNER_COMMENT_TEXT_MAX_LENGTH)
    .optional()
    .describe(PLANNER_NOTE_TEXT_FORMAT_DESCRIPTION),
  width: z.number().int().positive().max(2000).optional().describe(NOTE_WIDTH_DESCRIPTION),
});

const DeleteNoteSchema = z.object({
  commentId: z.string().uuid(),
  op: z.literal('deleteNote'),
});

const LINK_ENDPOINT_DESCRIPTION =
  'Board card id: tracker issue key, comment:{notes[].id} (raw notes[].id is rewritten), or ref:<createNote.ref> of a note created earlier in this patch';

const AnchorSchema = z.enum(['left', 'right', 'top', 'bottom']);

const UpsertLinkSchema = z.object({
  fromAnchor: AnchorSchema.nullable().optional(),
  fromTaskId: z
    .string()
    .min(1)
    .max(255)
    .describe(LINK_ENDPOINT_DESCRIPTION),
  id: z.string().min(1).max(255),
  op: z.literal('upsertLink'),
  toAnchor: AnchorSchema.nullable().optional(),
  toTaskId: z
    .string()
    .min(1)
    .max(255)
    .describe(LINK_ENDPOINT_DESCRIPTION),
});

const DeleteLinkSchema = z.object({
  linkId: z.string().min(1).max(255),
  op: z.literal('deleteLink'),
});

const UpsertFeatureDraftSchema = z.object({
  id: z.string().trim().min(1).max(80),
  issueKeys: z.array(z.string().trim().min(1).max(80)).max(500).optional(),
  name: z.string().trim().min(1).max(255),
  op: z.literal('upsertFeatureDraft'),
});

const CreateGoalSchema = z.object({
  goalType: z.enum(['delivery', 'discovery']),
  op: z.literal('createGoal'),
  /** Строка квартального плана цели (QG5): цель видна в этой строке на доске квартала (QG8). */
  planRow: SprintGoalPlanRowSchema.optional(),
  text: z.string().trim().min(1).max(2000),
});

const UpdateGoalSchema = z.object({
  done: z.boolean().optional(),
  id: z.string().uuid(),
  op: z.literal('updateGoal'),
  /** Привязать к строке плана; null — снять привязку. */
  planRow: SprintGoalPlanRowSchema.nullable().optional(),
  text: z.string().trim().min(1).max(2000).optional(),
});

const DeleteGoalSchema = z.object({
  id: z.string().uuid(),
  op: z.literal('deleteGoal'),
});

const SprintPlanPatchOpSchema = z.discriminatedUnion('op', [
  UpsertPositionSchema,
  DeletePositionSchema,
  CreateNoteSchema,
  UpdateNoteSchema,
  DeleteNoteSchema,
  UpsertLinkSchema,
  DeleteLinkSchema,
  UpsertFeatureDraftSchema,
  CreateGoalSchema,
  UpdateGoalSchema,
  DeleteGoalSchema,
]);

export const SprintPlanPatchOpsSchema = z
  .array(SprintPlanPatchOpSchema)
  .min(1)
  .max(MAX_OPS);

function assertUpdateNoteHasFields(op: SprintPlanPatchOp): void {
  if (op.op !== 'updateNote') {
    return;
  }
  const hasField =
    op.assigneeId !== undefined ||
    op.color !== undefined ||
    op.day !== undefined ||
    op.height !== undefined ||
    op.parent !== undefined ||
    op.part !== undefined ||
    op.text !== undefined ||
    op.width !== undefined;
  if (!hasField) {
    throw new ZodError([
      {
        code: 'custom',
        message: 'updateNote requires at least one field to change',
        path: ['updateNote'],
      },
    ]);
  }
}

function assertUpdateGoalHasFields(op: SprintPlanPatchOp): void {
  if (op.op !== 'updateGoal') {
    return;
  }
  if (op.done === undefined && op.text === undefined) {
    throw new ZodError([
      {
        code: 'custom',
        message: 'updateGoal requires text and/or done',
        path: ['updateGoal'],
      },
    ]);
  }
}

function assertNoteRefsResolve(ops: SprintPlanPatchOp[]): void {
  const errors = findPlanPatchNoteRefErrors(ops);
  if (errors.length === 0) {
    return;
  }
  throw new ZodError(errors.map((message) => ({ code: 'custom', message, path: ['ref'] })));
}

export function parseSprintPlanPatchOps(raw: unknown): SprintPlanPatchOp[] {
  const ops = SprintPlanPatchOpsSchema.parse(raw) as SprintPlanPatchOp[];
  for (const op of ops) {
    assertUpdateNoteHasFields(op);
    assertUpdateGoalHasFields(op);
  }
  assertNoteRefsResolve(ops);
  return ops;
}

export const SPRINT_PLAN_PATCH_MAX_OPS = MAX_OPS;
