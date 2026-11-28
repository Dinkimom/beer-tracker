'use client';

import type { PlannerVideoLink } from '@/lib/planner/plannerVideoLink';

import { Icon } from '@/components/Icon';
import { ZIndex } from '@/constants';
import { useI18n } from '@/contexts/LanguageContext';

import { PlannerVideoPlayer } from './PlannerVideoPlayer';

/** Кадр 16:9, который целиком помещается в окно вместе с подписью под ним. */
const VIDEO_FRAME_WIDTH_CLASS = 'w-[min(100%,1280px,calc((100vh-11rem)*16/9))]';

interface SwimlaneVideoLightboxBodyProps {
  author?: string;
  caption?: string;
  video: PlannerVideoLink;
}

/** Видео в полноэкранном просмотре: плеер, под ним — подпись с автором и ссылка на оригинал. */
export function SwimlaneVideoLightboxBody({ author, caption, video }: SwimlaneVideoLightboxBodyProps) {
  const { t } = useI18n();
  return (
    <div
      className={`flex flex-col ${VIDEO_FRAME_WIDTH_CLASS}`}
      style={{ zIndex: ZIndex.modal }}
      onClick={(event) => event.stopPropagation()}
    >
      <PlannerVideoPlayer
        className="aspect-video w-full rounded-lg shadow-2xl ring-1 ring-white/10"
        title={caption || t('sprintPlanner.swimlane.quickAddMenu.videoTitle')}
        video={video}
      />
      <div className="mt-3 flex items-start justify-between gap-4 px-1 font-sans text-white">
        <div className="min-w-0">
          {caption ? <p className="truncate text-sm font-medium sm:text-base">{caption}</p> : null}
          {author ? (
            <p aria-label={t('comments.authorAria', { name: author })} className="truncate text-xs text-white/60 sm:text-sm">
              {author}
            </p>
          ) : null}
        </div>
        <a
          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md bg-white/10 px-2.5 py-1 text-xs text-white/85 transition-colors hover:bg-white/20 hover:text-white active:bg-white/25 sm:text-sm"
          href={video.url}
          rel="noopener noreferrer"
          target="_blank"
        >
          {t('sprintPlanner.swimlane.quickAddMenu.videoOpenOriginal')}
          <Icon className="h-3.5 w-3.5" name="arrow-right" />
        </a>
      </div>
    </div>
  );
}
