import type { PlannerVideoLink } from '@/lib/planner/plannerVideoLink';

interface PlannerVideoPlayerProps {
  className?: string;
  title: string;
  video: PlannerVideoLink;
}

/** Плеер видео-карточки: `iframe` сервиса или `<video>` для прямой ссылки на файл. Запускается сразу. */
export function PlannerVideoPlayer({ className = '', title, video }: PlannerVideoPlayerProps) {
  if (video.provider === 'file') {
    return <video autoPlay className={`bg-black ${className}`} controls src={video.embedUrl} title={title} />;
  }
  return (
    <iframe
      allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
      allowFullScreen
      className={`border-0 bg-black ${className}`}
      referrerPolicy="strict-origin-when-cross-origin"
      src={video.embedUrl}
      title={title}
    />
  );
}
