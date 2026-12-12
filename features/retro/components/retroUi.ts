import type { RetroBoard, RetroColumn, RetroColumnPreset } from '@/lib/retro/retroBoard';
import type { CSSProperties } from 'react';

import { retroColumnLabel } from '@/lib/retro/retroBoard';
import { isRetroBackgroundPhoto, RETRO_BACKGROUND_CUSTOM, type RetroBackgroundPhoto } from '@/lib/retro/retroBoardShared';
import { publicAssetPath } from '@/lib/staticDemoBuild';

export const retroFactsSectionTitleClass =
  'text-[11px] font-semibold uppercase tracking-wider text-ds-text-muted';

export const retroFactsCaptionClass = 'text-[11px] leading-4 text-ds-text-muted';

export const retroFactsTableClass =
  'divide-y divide-gray-200 border-y border-gray-200 dark:divide-gray-700 dark:border-gray-700';

export const retroFactsPairGridClass =
  'grid grid-cols-[minmax(0,1fr)_4.75rem_3.25rem] items-baseline gap-2';

/** Колонка ретро: тот же жёлоб, что у канбана, но фон прозрачнее — стекло читается. */
export const retroListClass =
  'retro-column-glass flex max-h-full w-[280px] shrink-0 flex-col overflow-hidden rounded-xl border border-gray-200 text-gray-800 dark:border-white/10 dark:text-gray-100';

export const retroListDropClass =
  'retro-column-glass flex max-h-full w-[280px] shrink-0 flex-col overflow-hidden rounded-xl border border-blue-400/70 !bg-blue-500/[0.1] text-gray-800 dark:border-blue-400/50 dark:!bg-blue-500/15 dark:text-gray-100';

/** Карточка на сером/glass-жёлобе — как канбан, с тенью картона как на доске. */
export const retroCardSurfaceClass =
  'retro-card-cardboard group relative mx-2 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-gray-900 dark:border-white/15 dark:bg-white/[0.08] dark:text-gray-100';

export function retroCardDragId(ownerSprintId: number, cardId: string): string {
  return `retro-card:${ownerSprintId}:${cardId}`;
}

export function retroColumnDragId(columnId: string): string {
  return `retro-column:${columnId}`;
}

export function retroColumnTitle(column: RetroColumn, t: (key: string) => string): string {
  return retroColumnLabel(
    column,
    (preset: RetroColumnPreset) => t(`retro.presets.${preset}`),
    t('retro.untitledColumn')
  );
}

/** Готовое фото фона: полный кадр для доски или миниатюра для плитки выбора. */
export function retroBackgroundPhotoUrl(photo: RetroBackgroundPhoto, size: 'full' | 'thumb'): string {
  return publicAssetPath(`/assets/retro-backgrounds/${photo}${size === 'thumb' ? '-thumb' : ''}.webp`);
}

/** Чем красить область доски: класс заливки или картинка под вуалью темы (`.retro-bg-image`). */
export function retroBackgroundPaint(board: Pick<RetroBoard, 'background' | 'backgroundImage'>): {
  className: string;
  isImage: boolean;
  style?: CSSProperties;
} {
  const { background, backgroundImage } = board;
  if (!background) return { className: 'bg-white dark:bg-transparent', isImage: false };
  const imageUrl = retroBackgroundImageUrl(background, backgroundImage);
  if (!imageUrl) return { className: `retro-bg-${background}`, isImage: false };
  return {
    className: 'retro-bg-image',
    isImage: true,
    style: { '--retro-bg-image': `url("${imageUrl}")` } as CSSProperties,
  };
}

function retroBackgroundImageUrl(background: string, backgroundImage: string | undefined): string | null {
  if (background === RETRO_BACKGROUND_CUSTOM) return backgroundImage ?? null;
  return isRetroBackgroundPhoto(background) ? retroBackgroundPhotoUrl(background, 'full') : null;
}
