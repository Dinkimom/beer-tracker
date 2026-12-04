import {
  type ExcalidrawCommentScene,
  excalidrawSceneHasDrawableElements,
  listDrawableExcalidrawElements,
  resolveExcalidrawSceneBackground,
} from '@/lib/comments/excalidrawCommentPayload';

/**
 * Длинная сторона растра превью. Карточка схемы на доске бывает шириной в тысячу
 * пикселей, на ретине и в увеличенном масштабе доски — вдвое-втрое больше, поэтому
 * растр берётся с запасом, а мелкая сцена растягивается при рендере, а не в `<img>`.
 */
const PREVIEW_LONG_EDGE_PX = 2048;
const PREVIEW_PADDING_PX = 16;

/** Масштаб, при котором длинная сторона сцены становится `PREVIEW_LONG_EDGE_PX`. */
export function resolveExcalidrawPreviewDimensions(width: number, height: number) {
  const longEdge = Math.max(width, height);
  const scale = longEdge > 0 ? PREVIEW_LONG_EDGE_PX / longEdge : 1;
  return {
    height: Math.round(height * scale),
    scale,
    width: Math.round(width * scale),
  };
}

/** PNG data URL превью сцены, либо null если рисовать нечего. */
export async function renderExcalidrawScenePreview(
  scene: ExcalidrawCommentScene
): Promise<string | null> {
  if (!excalidrawSceneHasDrawableElements(scene)) {
    return null;
  }
  const { exportToCanvas } = await import('@excalidraw/excalidraw');
  const canvas = await exportToCanvas({
    appState: {
      exportBackground: true,
      viewBackgroundColor: resolveExcalidrawSceneBackground(scene),
    },
    elements: listDrawableExcalidrawElements(scene) as never,
    exportPadding: PREVIEW_PADDING_PX,
    files: (scene.files ?? null) as never,
    getDimensions: resolveExcalidrawPreviewDimensions,
  });
  return canvas.toDataURL('image/png');
}
