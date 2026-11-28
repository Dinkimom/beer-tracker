'use client';

import type { MouseEvent } from 'react';

import { observer } from 'mobx-react-lite';
import { useState } from 'react';

import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useI18n } from '@/contexts/LanguageContext';
import { useRootStore } from '@/lib/layers';
import { parsePlannerVideoLink, PLANNER_VIDEO_PROVIDER_LABELS } from '@/lib/planner/plannerVideoLink';

import { PhotoCardImage } from './PhotoCardImage';
import { PlannerVideoPlayer } from './PlannerVideoPlayer';

const PLAYER_BUTTON_CLASS =
  '!h-6 !w-6 !min-h-0 !min-w-0 !justify-center !rounded-md !border-0 !bg-black/65 !p-0 text-white shadow-sm hover:!bg-black/85';

interface TaskCardSwimlaneVideoWellProps {
  caption?: string;
  taskId: string;
  /** Кадр-превью сервиса; `undefined` — нет или ещё не пора грузить. */
  thumbnailUrl?: string;
  videoUrl: string;
}

/**
 * Колодец видео-карточки: кадр с кнопкой воспроизведения, по клику на карточке — плеер прямо
 * в ней. Играет одна карточка на доске (`tools.playingVideoTaskId`).
 */
export const TaskCardSwimlaneVideoWell = observer(function TaskCardSwimlaneVideoWell({
  caption,
  taskId,
  thumbnailUrl,
  videoUrl,
}: TaskCardSwimlaneVideoWellProps) {
  const { t } = useI18n();
  const { tools } = useRootStore().sprintPlannerUi;
  // Превью грузится с чужого сервиса: не открылось — остаётся тёмный экран с кнопкой.
  const [failedThumbnailUrl, setFailedThumbnailUrl] = useState<string | null>(null);
  const link = parsePlannerVideoLink(videoUrl);
  const video = tools.playingVideoTaskId === taskId ? link : null;
  const providerLabel = link ? PLANNER_VIDEO_PROVIDER_LABELS[link.provider] : null;

  if (!video) {
    return (
      <>
        {thumbnailUrl && failedThumbnailUrl !== thumbnailUrl ? (
          <PhotoCardImage
            className="pointer-events-none"
            lazy
            src={thumbnailUrl}
            onError={() => setFailedThumbnailUrl(thumbnailUrl)}
          />
        ) : null}
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white shadow-md">
            <Icon className="h-5 w-5" name="play-fill" />
          </span>
        </span>
        {providerLabel ? (
          <span className="pointer-events-none absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 font-sans text-[10px] font-medium leading-none text-white">
            {providerLabel}
          </span>
        ) : null}
      </>
    );
  }

  // Кнопки стоят с отступом от края — там рукоятки ресайза карточки; жест и клик до карточки не доходят.
  const stopCardGesture = (event: MouseEvent) => event.stopPropagation();
  const expandLabel = t('sprintPlanner.swimlane.quickAddMenu.videoExpand');
  const stopLabel = t('sprintPlanner.swimlane.quickAddMenu.videoStop');
  return (
    <>
      <PlannerVideoPlayer
        className="absolute inset-0 h-full w-full"
        title={caption || t('sprintPlanner.swimlane.quickAddMenu.videoTitle')}
        video={video}
      />
      <span
        className="absolute right-6 top-4 z-10 flex gap-1"
        onClick={stopCardGesture}
        onMouseDown={stopCardGesture}
        onPointerDown={stopCardGesture}
      >
        <Button
          aria-label={expandLabel}
          className={PLAYER_BUTTON_CLASS}
          title={expandLabel}
          type="button"
          variant="ghost"
          onClick={() => tools.openPhotoLightbox(taskId)}
        >
          <Icon className="h-3.5 w-3.5" name="maximize" />
        </Button>
        <Button
          aria-label={stopLabel}
          className={PLAYER_BUTTON_CLASS}
          title={stopLabel}
          type="button"
          variant="ghost"
          onClick={tools.stopVideo}
        >
          <Icon className="h-3.5 w-3.5" name="x" />
        </Button>
      </span>
    </>
  );
});
