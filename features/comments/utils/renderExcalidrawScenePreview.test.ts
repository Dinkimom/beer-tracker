import { describe, expect, it } from 'vitest';

import {
  renderExcalidrawScenePreview,
  resolveExcalidrawPreviewDimensions,
} from './renderExcalidrawScenePreview';

describe('renderExcalidrawScenePreview', () => {
  it('returns null when the scene has nothing to draw', async () => {
    await expect(
      renderExcalidrawScenePreview({ elements: [], v: 1 })
    ).resolves.toBeNull();
  });

  it('scales a small scene up so the long edge stays sharp on a wide card', () => {
    expect(resolveExcalidrawPreviewDimensions(512, 256)).toEqual({
      height: 1024,
      scale: 4,
      width: 2048,
    });
  });

  it('scales a huge scene down to the same long edge', () => {
    expect(resolveExcalidrawPreviewDimensions(1000, 4096)).toEqual({
      height: 2048,
      scale: 0.5,
      width: 500,
    });
  });
});
