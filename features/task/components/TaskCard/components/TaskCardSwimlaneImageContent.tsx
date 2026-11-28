'use client';

import type { ReactNode } from 'react';

import { Icon } from '@/components/Icon';
import { usePlannerRemoteMediaEnabled } from '@/contexts/PlannerRemoteMediaContext';
import {
  getPhotoCardCaptionClass,
  getPhotoCardEmptySlotClass,
  getPhotoCardWellClass,
  resolveAnnotationWellCursorClass,
} from '@/features/task/utils/photoCardSurface';
import { resolveDeferredPlannerMediaUrl } from '@/features/task/utils/plannerRemoteMedia';

import { PhotoCardImage } from './PhotoCardImage';
import { useTaskCardSwimlaneImageDraft } from './TaskCardSwimlaneImageDraftContext';
import { TaskCardSwimlaneImageDraftEditor } from './TaskCardSwimlaneImageDraftEditor';
import { TaskCardSwimlaneVideoWell } from './TaskCardSwimlaneVideoWell';

interface TaskCardSwimlaneImageContentProps {
  caption?: string;
  emptyLabel: string;
  imageUrl?: string;
  isDragging?: boolean;
  isResizing?: boolean;
  /** Id карточки: по нему видео-карточка знает, что играет именно она. */
  taskId: string;
  /** Ссылка на видео: поверх превью — кнопка воспроизведения, без превью — тёмный экран. */
  videoUrl?: string;
  /** Lightbox доступен — только для cursor-zoom-in; открытие по клику на карточке. */
  onPhotoClick?: () => void;
}

function renderPhotoCardWellBody(params: {
  displayUrl?: string;
  emptyLabel: string;
  imageUrl?: string;
}): ReactNode {
  if (params.displayUrl) {
    return <PhotoCardImage className="pointer-events-none" lazy src={params.displayUrl} />;
  }
  if (params.imageUrl) {
    return null;
  }
  return (
    <div className={getPhotoCardEmptySlotClass()}>
      <Icon className="h-5 w-5" name="image" />
      <span>{params.emptyLabel}</span>
    </div>
  );
}

export function TaskCardSwimlaneImageContent({
  caption,
  emptyLabel,
  imageUrl,
  isDragging = false,
  isResizing = false,
  taskId,
  videoUrl,
  onPhotoClick,
}: TaskCardSwimlaneImageContentProps) {
  const imageDraft = useTaskCardSwimlaneImageDraft();
  const loadRemoteMedia = usePlannerRemoteMediaEnabled();
  if (imageDraft) {
    return <TaskCardSwimlaneImageDraftEditor draft={imageDraft} />;
  }
  const displayUrl = resolveDeferredPlannerMediaUrl(imageUrl, loadRemoteMedia);
  const showZoomCursor = !videoUrl && Boolean(displayUrl && onPhotoClick);
  const wellCursorClass = resolveAnnotationWellCursorClass({ isDragging, isResizing, showZoomCursor });
  const videoCursorClass = videoUrl && onPhotoClick && wellCursorClass === '' ? ' cursor-pointer' : '';

  return (
    <div className="flex h-full min-h-0 w-full flex-col">
      <div
        className={`${getPhotoCardWellClass()}${videoUrl ? ' !bg-[#16181b]' : ''}${wellCursorClass}${videoCursorClass}`}
        data-swimlane-video-card={videoUrl ? '' : undefined}
      >
        {videoUrl ? (
          <TaskCardSwimlaneVideoWell
            caption={caption}
            taskId={taskId}
            thumbnailUrl={displayUrl}
            videoUrl={videoUrl}
          />
        ) : (
          renderPhotoCardWellBody({ displayUrl, emptyLabel, imageUrl })
        )}
      </div>
      {caption ? <span className={getPhotoCardCaptionClass()}>{caption}</span> : null}
    </div>
  );
}
