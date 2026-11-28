import { describe, expect, it } from 'vitest';

import { parsePlannerVideoLink } from './plannerVideoLink';

const YT = 'dQw4w9WgXcQ';
const RUTUBE_ID = '0123456789abcdef0123456789abcdef';

describe('parsePlannerVideoLink', () => {
  it.each([
    [`https://www.youtube.com/watch?v=${YT}`],
    [`https://youtu.be/${YT}?si=abc`],
    [`https://m.youtube.com/watch?v=${YT}&list=PL1`],
    [`https://www.youtube.com/shorts/${YT}`],
    [`https://www.youtube.com/live/${YT}`],
    [`https://www.youtube.com/embed/${YT}`],
  ])('recognizes YouTube link %s', (url) => {
    expect(parsePlannerVideoLink(url)).toEqual({
      embedUrl: `https://www.youtube-nocookie.com/embed/${YT}?autoplay=1`,
      provider: 'youtube',
      thumbnailUrl: `https://i.ytimg.com/vi/${YT}/hqdefault.jpg`,
      url,
    });
  });

  it.each([
    ['t=90', 90],
    ['t=1m30s', 90],
    ['start=15', 15],
    ['t=1h2s', 3602],
  ])('keeps the YouTube start time from %s', (param, seconds) => {
    expect(parsePlannerVideoLink(`https://youtu.be/${YT}?${param}`)?.embedUrl).toBe(
      `https://www.youtube-nocookie.com/embed/${YT}?autoplay=1&start=${seconds}`
    );
  });

  it('recognizes Vimeo links, including unlisted ones with a hash', () => {
    expect(parsePlannerVideoLink('https://vimeo.com/76979871')).toMatchObject({
      embedUrl: 'https://player.vimeo.com/video/76979871?autoplay=1',
      provider: 'vimeo',
    });
    expect(parsePlannerVideoLink('https://vimeo.com/76979871/abc123def0')?.embedUrl).toBe(
      'https://player.vimeo.com/video/76979871?autoplay=1&h=abc123def0'
    );
    expect(parsePlannerVideoLink('https://player.vimeo.com/video/76979871?h=abc123')?.embedUrl).toBe(
      'https://player.vimeo.com/video/76979871?autoplay=1&h=abc123'
    );
  });

  it('recognizes Rutube links with a thumbnail and a private key', () => {
    expect(parsePlannerVideoLink(`https://rutube.ru/video/${RUTUBE_ID}/`)).toMatchObject({
      embedUrl: `https://rutube.ru/play/embed/${RUTUBE_ID}`,
      provider: 'rutube',
      thumbnailUrl: `https://rutube.ru/api/video/${RUTUBE_ID}/thumbnail/?redirect=1`,
    });
    expect(parsePlannerVideoLink(`https://rutube.ru/video/private/${RUTUBE_ID}/?p=Key_1`)?.embedUrl).toBe(
      `https://rutube.ru/play/embed/${RUTUBE_ID}?p=Key_1`
    );
  });

  it.each([
    ['https://vk.com/video-22822305_456241864'],
    ['https://vkvideo.ru/video-22822305_456241864'],
    ['https://vk.com/feed?z=video-22822305_456241864%2Fpl_cat'],
    ['https://vk.com/video_ext.php?oid=-22822305&id=456241864&hd=2'],
  ])('recognizes VK Video link %s', (url) => {
    expect(parsePlannerVideoLink(url)).toMatchObject({
      embedUrl: 'https://vk.com/video_ext.php?oid=-22822305&id=456241864&hd=2&autoplay=1',
      provider: 'vk',
    });
  });

  it('recognizes Loom share links', () => {
    expect(parsePlannerVideoLink(`https://www.loom.com/share/${RUTUBE_ID}?sid=1`)).toMatchObject({
      embedUrl: `https://www.loom.com/embed/${RUTUBE_ID}?autoplay=1`,
      provider: 'loom',
    });
  });

  it('treats a direct link to a video file as a video', () => {
    const url = 'https://cdn.example.com/demo/release.MP4?token=1';
    expect(parsePlannerVideoLink(url)).toEqual({ embedUrl: url, provider: 'file', url });
  });

  it('trims whitespace around the link', () => {
    expect(parsePlannerVideoLink(`  https://youtu.be/${YT}\n`)?.url).toBe(`https://youtu.be/${YT}`);
  });

  it.each([
    [''],
    [null],
    ['just a note'],
    [`смотри https://youtu.be/${YT}`],
    ['https://example.com/watch?v=dQw4w9WgXcQ'],
    ['https://www.youtube.com/watch?v=short'],
    ['https://www.youtube.com/@channel'],
    ['https://vimeo.com/channels/staffpicks'],
    ['https://rutube.ru/video/not-an-id/'],
    ['https://example.com/photo.png'],
    [`data:text/html,youtu.be/${YT}`],
    [`ftp://youtu.be/${YT}`],
    [`https://youtu.be/${YT}?x=${'a'.repeat(2000)}`],
  ])('ignores %s', (text) => {
    expect(parsePlannerVideoLink(text)).toBeNull();
  });

  it('never puts the pasted host into the player address', () => {
    const link = parsePlannerVideoLink(`https://youtube.com.evil.example/watch?v=${YT}`);
    expect(link).toBeNull();
  });
});
