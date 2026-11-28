/**
 * Ссылка на видео для фотокарточки планера: по тексту из буфера определяем сервис, собираем
 * адрес плеера и превью. Адрес плеера всегда строится из разобранного id на известном хосте —
 * чужой URL в `iframe` не попадает. Чистый модуль: без React и DOM.
 */

type PlannerVideoProvider = 'file' | 'loom' | 'rutube' | 'vimeo' | 'vk' | 'youtube';

export interface PlannerVideoLink {
  /** Адрес для `iframe`; у `file` — сам файл для `<video>`. */
  embedUrl: string;
  provider: PlannerVideoProvider;
  /** Кадр-превью, если сервис отдаёт его по id без запроса к API. */
  thumbnailUrl?: string;
  /** Исходная ссылка — её и храним. */
  url: string;
}

export const PLANNER_VIDEO_URL_MAX_LENGTH = 2000;

/** Название сервиса для метки на карточке; у прямой ссылки на файл метки нет. */
export const PLANNER_VIDEO_PROVIDER_LABELS: Record<PlannerVideoProvider, string | null> = {
  file: null,
  loom: 'Loom',
  rutube: 'Rutube',
  vimeo: 'Vimeo',
  vk: 'VK Video',
  youtube: 'YouTube',
};

const VIDEO_FILE_PATH_RE = /\.(?:mp4|m4v|mov|ogv|webm)$/i;
const YOUTUBE_ID_RE = /^[\w-]{11}$/;
const YOUTUBE_PATH_ID_RE = /^\/(?:embed|live|shorts|v)\/([\w-]{11})(?:\/|$)/;
const VIMEO_PATH_RE = /^\/(?:video\/)?(\d+)(?:\/([\da-f]+))?\/?$/i;
const RUTUBE_PATH_RE = /^\/(?:video\/(?:private\/)?|play\/embed\/|shorts\/)([\da-f]{32})\/?$/i;
const VK_VIDEO_ID_RE = /(?:video|clip)(-?\d+)_(\d+)/;
const LOOM_PATH_RE = /^\/(?:share|embed)\/([\da-f]{32})\/?$/i;

type VideoLinkParts = Omit<PlannerVideoLink, 'url'>;

function hostWithoutPrefix(hostname: string): string {
  return hostname.toLowerCase().replace(/^(?:www|m|music)\./, '');
}

/** `t=90`, `t=1m30s`, `start=90` → секунды. */
function youtubeStartSeconds(params: URLSearchParams): number {
  const raw = params.get('t') ?? params.get('start') ?? '';
  if (/^\d+$/.test(raw)) {
    return Number(raw);
  }
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(raw);
  if (!match || raw === '') {
    return 0;
  }
  return Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
}

function youtubeId(host: string, url: URL): string | null {
  if (host === 'youtu.be') {
    const id = url.pathname.slice(1).split('/')[0] ?? '';
    return YOUTUBE_ID_RE.test(id) ? id : null;
  }
  if (host !== 'youtube.com' && host !== 'youtube-nocookie.com') {
    return null;
  }
  const fromQuery = url.pathname === '/watch' ? url.searchParams.get('v') : null;
  if (fromQuery && YOUTUBE_ID_RE.test(fromQuery)) {
    return fromQuery;
  }
  return YOUTUBE_PATH_ID_RE.exec(url.pathname)?.[1] ?? null;
}

function parseYoutube(host: string, url: URL): VideoLinkParts | null {
  const id = youtubeId(host, url);
  if (!id) {
    return null;
  }
  const start = youtubeStartSeconds(url.searchParams);
  const startParam = start > 0 ? `&start=${start}` : '';
  return {
    embedUrl: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1${startParam}`,
    provider: 'youtube',
    thumbnailUrl: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  };
}

function parseVimeo(host: string, url: URL): VideoLinkParts | null {
  if (host !== 'vimeo.com' && host !== 'player.vimeo.com') {
    return null;
  }
  const match = VIMEO_PATH_RE.exec(url.pathname);
  if (!match) {
    return null;
  }
  const hash = match[2] ?? url.searchParams.get('h') ?? '';
  const hashParam = /^[\da-f]+$/i.test(hash) ? `&h=${hash}` : '';
  return {
    embedUrl: `https://player.vimeo.com/video/${match[1]}?autoplay=1${hashParam}`,
    provider: 'vimeo',
  };
}

function parseRutube(host: string, url: URL): VideoLinkParts | null {
  if (host !== 'rutube.ru') {
    return null;
  }
  const id = RUTUBE_PATH_RE.exec(url.pathname)?.[1];
  if (!id) {
    return null;
  }
  const privateKey = url.searchParams.get('p') ?? '';
  const keyParam = /^[\w-]+$/.test(privateKey) ? `?p=${privateKey}` : '';
  return {
    embedUrl: `https://rutube.ru/play/embed/${id}${keyParam}`,
    provider: 'rutube',
    thumbnailUrl: `https://rutube.ru/api/video/${id}/thumbnail/?redirect=1`,
  };
}

function parseVk(host: string, url: URL): VideoLinkParts | null {
  if (host !== 'vk.com' && host !== 'vk.ru' && host !== 'vkvideo.ru') {
    return null;
  }
  if (url.pathname === '/video_ext.php') {
    const oid = url.searchParams.get('oid') ?? '';
    const id = url.searchParams.get('id') ?? '';
    return /^-?\d+$/.test(oid) && /^\d+$/.test(id) ? vkLink(oid, id) : null;
  }
  const match =
    VK_VIDEO_ID_RE.exec(url.pathname) ?? VK_VIDEO_ID_RE.exec(url.searchParams.get('z') ?? '');
  return match ? vkLink(match[1] ?? '', match[2] ?? '') : null;
}

function vkLink(ownerId: string, videoId: string): VideoLinkParts {
  return {
    embedUrl: `https://vk.com/video_ext.php?oid=${ownerId}&id=${videoId}&hd=2&autoplay=1`,
    provider: 'vk',
  };
}

function parseLoom(host: string, url: URL): VideoLinkParts | null {
  if (host !== 'loom.com') {
    return null;
  }
  const id = LOOM_PATH_RE.exec(url.pathname)?.[1];
  return id ? { embedUrl: `https://www.loom.com/embed/${id}?autoplay=1`, provider: 'loom' } : null;
}

function parseVideoFile(_host: string, url: URL): VideoLinkParts | null {
  return VIDEO_FILE_PATH_RE.test(url.pathname) ? { embedUrl: url.toString(), provider: 'file' } : null;
}

const VIDEO_LINK_PARSERS: ReadonlyArray<(host: string, url: URL) => VideoLinkParts | null> = [
  parseYoutube,
  parseVimeo,
  parseRutube,
  parseVk,
  parseLoom,
  parseVideoFile,
];

function parseHttpUrl(text: string): URL | null {
  if (text.length === 0 || text.length > PLANNER_VIDEO_URL_MAX_LENGTH || /\s/.test(text)) {
    return null;
  }
  try {
    const url = new URL(text);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : null;
  } catch {
    return null;
  }
}

/** Текст целиком — одна ссылка на видео известного сервиса или на видеофайл; иначе `null`. */
export function parsePlannerVideoLink(text: string | null | undefined): PlannerVideoLink | null {
  const trimmed = text?.trim() ?? '';
  const url = parseHttpUrl(trimmed);
  if (!url) {
    return null;
  }
  const host = hostWithoutPrefix(url.hostname);
  for (const parse of VIDEO_LINK_PARSERS) {
    const parts = parse(host, url);
    if (parts) {
      return { ...parts, url: trimmed };
    }
  }
  return null;
}
