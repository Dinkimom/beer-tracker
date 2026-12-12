import {
  bitmapFromPlannerImageFile,
  blobFromCanvas,
  PLANNER_IMAGE_DECODE_MAX_BYTES,
  scaledPlannerImageSize,
} from '@/features/task/utils/compressPlannerImageFile';
import { isAcceptableRetroImageDataUrl } from '@/lib/retro/retroBoardShared';

/** От лучшего к худшему: берём первый вариант, который помещается в лимит картинки доски ретро. */
const ATTEMPTS = [
  { maxEdge: 1920, quality: 0.8 },
  { maxEdge: 1600, quality: 0.7 },
  { maxEdge: 1280, quality: 0.6 },
  { maxEdge: 1024, quality: 0.5 },
] as const;

function blobToDataUrl(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
    reader.onerror = () => resolve(null);
    reader.readAsDataURL(blob);
  });
}

async function encodeBitmap(bitmap: ImageBitmap, maxEdge: number, quality: number): Promise<string | null> {
  const { height, width } = scaledPlannerImageSize(bitmap.width, bitmap.height, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  // JPEG без прозрачности: под прозрачными участками — белый, а не чёрный.
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, width, height);
  const blob = await blobFromCanvas(canvas, 'image/jpeg', quality);
  return blob ? blobToDataUrl(blob) : null;
}

/**
 * Файл с диска → data URL для фона доски ретро. Картинка едет в доске целиком, поэтому её
 * уменьшают и сжимают, пока не влезет в лимит; `null` — не картинка или не удалось уложиться.
 */
export async function retroBackgroundDataUrlFromFile(file: File): Promise<string | null> {
  if (!file.type.startsWith('image/') || file.size <= 0 || file.size > PLANNER_IMAGE_DECODE_MAX_BYTES) {
    return null;
  }
  const bitmap = await bitmapFromPlannerImageFile(file);
  if (!bitmap) return null;
  try {
    for (const attempt of ATTEMPTS) {
      const dataUrl = await encodeBitmap(bitmap, attempt.maxEdge, attempt.quality);
      if (dataUrl && isAcceptableRetroImageDataUrl(dataUrl)) return dataUrl;
    }
    return null;
  } finally {
    bitmap.close();
  }
}
