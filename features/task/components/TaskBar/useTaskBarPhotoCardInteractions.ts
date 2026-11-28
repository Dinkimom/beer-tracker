import type { Task } from '@/types';

import { useCallback } from 'react';

import { isSwimlaneImageTask } from '@/features/task/utils/swimlaneImageTask';
import { useRootStore } from '@/lib/layers';

import { usePhotoCardDragClickGuard } from './usePhotoCardDragClickGuard';

export function useTaskBarPhotoCardInteractions(task: Task, effectiveIsDragging: boolean) {
  const { sprintPlannerUi } = useRootStore();
  const isPhotoCard = isSwimlaneImageTask(task);
  const photoClickGuard = usePhotoCardDragClickGuard(isPhotoCard, effectiveIsDragging);
  // Клик по фото открывает просмотр, по видео — запускает его прямо в карточке.
  const isVideoCard = Boolean(task.videoUrl);
  const openPhotoLightbox = useCallback(() => {
    if (isVideoCard) {
      sprintPlannerUi.tools.playVideo(task.id);
      return;
    }
    sprintPlannerUi.tools.openPhotoLightbox(task.id);
  }, [isVideoCard, sprintPlannerUi, task.id]);
  const getPhotoClickSuppress = isPhotoCard
    ? () => photoClickGuard.suppressOpenRef.current
    : undefined;
  const beginPhotoGesture = isPhotoCard ? photoClickGuard.beginGesture : undefined;

  return {
    beginPhotoGesture,
    getPhotoClickSuppress,
    isPhotoCard,
    openPhotoLightbox,
  };
}
