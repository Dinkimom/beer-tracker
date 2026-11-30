import {
  emptyExcalidrawCommentScene,
  EXCALIDRAW_SCENE_MAX_BYTES,
  parseExcalidrawSceneJson,
  serializeExcalidrawScene,
  trimExcalidrawSceneName,
  type ExcalidrawCommentScene,
} from '@/lib/comments/excalidrawCommentPayload';
import { mergeExcalidrawScenes } from '@/lib/comments/excalidrawSceneMerge';

import {
  getPlannerCommentStoredBytes,
  insertPlannerFileComment,
  updatePlannerCommentStoredBytes,
} from './sprintPlannerFilesRepository';

const DIAGRAM_SCENE_CONTENT_TYPE = 'application/json';

export function insertSprintDiagramComment(input: {
  assigneeId: string;
  commentId: string | undefined;
  createdBy: string | null;
  day: number;
  height: number;
  name?: string;
  organizationId: string;
  part: number;
  sprintId: number;
  width: number;
}): Promise<unknown> {
  const name = trimExcalidrawSceneName(input.name);
  const data = Buffer.alloc(0);
  return insertPlannerFileComment({
    assigneeId: input.assigneeId,
    commentId: input.commentId,
    contentType: DIAGRAM_SCENE_CONTENT_TYPE,
    createdBy: input.createdBy,
    data,
    day: input.day,
    height: input.height,
    kind: 'diagram',
    organizationId: input.organizationId,
    part: input.part,
    sprintId: input.sprintId,
    storeObject: false,
    text: name ?? '',
    width: input.width,
  });
}

export async function getSprintCommentDiagramScene(input: {
  commentId: string;
  organizationId: string;
  sprintId: number;
}): Promise<ExcalidrawCommentScene | null> {
  const stored = await getPlannerCommentStoredBytes({ ...input, kind: 'diagram' });
  if (!stored) {
    return null;
  }
  if (stored.data.length === 0) {
    return emptyExcalidrawCommentScene();
  }
  return parseExcalidrawSceneJson(stored.data.toString('utf8'));
}

function assertDiagramSceneSize(serialized: string): boolean {
  return Buffer.byteLength(serialized, 'utf8') <= EXCALIDRAW_SCENE_MAX_BYTES;
}

type PutDiagramSceneResult =
  | { scene: ExcalidrawCommentScene; status: 'ok' }
  | { status: 'not_found' }
  | { status: 'too_large' };

function parseStoredDiagramScene(data: Buffer): ExcalidrawCommentScene {
  if (data.length === 0) {
    return emptyExcalidrawCommentScene();
  }
  return parseExcalidrawSceneJson(data.toString('utf8')) ?? emptyExcalidrawCommentScene();
}

/**
 * Сохранить присланную копию схемы, слив её с записанной (правки других людей не теряются).
 * Возвращает сцену после слияния — её и показывать.
 */
export async function putSprintCommentDiagramScene(input: {
  commentId: string;
  organizationId: string;
  scene: ExcalidrawCommentScene;
  sprintId: number;
}): Promise<PutDiagramSceneResult> {
  const outcome = await updatePlannerCommentStoredBytes<PutDiagramSceneResult>({
    commentId: input.commentId,
    contentType: DIAGRAM_SCENE_CONTENT_TYPE,
    kind: 'diagram',
    organizationId: input.organizationId,
    sprintId: input.sprintId,
    update: (current) => {
      const merged = mergeExcalidrawScenes(parseStoredDiagramScene(current), input.scene);
      const serialized = serializeExcalidrawScene(merged);
      if (!assertDiagramSceneSize(serialized)) {
        return { result: { status: 'too_large' } };
      }
      return {
        data: Buffer.from(serialized, 'utf8'),
        result: { scene: merged, status: 'ok' },
        text: trimExcalidrawSceneName(merged.name) ?? '',
      };
    },
  });
  return outcome.found ? outcome.result : { status: 'not_found' };
}
