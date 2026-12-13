import { useQuery } from '@tanstack/react-query';

import type { LinkPreview } from './types';

export type VideoDetails = { title: string; author: string | null; thumbnail: string | null };

const Endpoint = 'https://www.youtube.com/oembed';
// Under the 24.8 days a timer can hold.
const Kept = 7 * 24 * 60 * 60_000;

/** Whether a card is a YouTube video devnull sent without its title, so YouTube is asked for it. */
export function needsVideoDetails(preview: LinkPreview | null | undefined): preview is LinkPreview {
  const embed = preview?.embed;

  return Boolean(preview?.url?.startsWith('https://') && embed && embed.provider?.toLowerCase() === 'youtube' && !embed.title?.trim());
}

/** The page title devnull scraped, when there is more to it than " - YouTube". */
export function scrapedTitle(title: string | null | undefined): string | null {
  const cleaned = (title ?? '').replace(/\s*-\s*YouTube\s*$/i, '').replace(/^\s*-\s*/, '').trim();

  return cleaned === '' ? null : cleaned;
}

export function readVideoDetails(json: unknown): VideoDetails | null {
  const data = json as { title?: unknown; author_name?: unknown; thumbnail_url?: unknown } | null;

  if (!data || typeof data.title !== 'string' || data.title.trim() === '') {
    return null;
  }

  return { title: data.title, author: typeof data.author_name === 'string' && data.author_name !== '' ? data.author_name : null, thumbnail: typeof data.thumbnail_url === 'string' && data.thumbnail_url.startsWith('https://') ? data.thumbnail_url : null };
}

async function fetchVideoDetails(url: string): Promise<VideoDetails | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8_000);

  try {
    const response = await fetch(`${Endpoint}?format=json&url=${encodeURIComponent(url)}`, { headers: { Accept: 'application/json' }, signal: controller.signal });

    return response.ok ? readVideoDetails(await response.json()) : null;
  } finally {
    clearTimeout(timer);
  }
}

/** A YouTube card's title and channel from YouTube's oEmbed, asked once and kept; null until known. */
export function useVideoDetails(preview: LinkPreview | null | undefined): VideoDetails | null {
  const wanted = needsVideoDetails(preview);
  const query = useQuery({ queryKey: ['video-details', wanted ? preview.url : null], queryFn: () => fetchVideoDetails(preview!.url), enabled: wanted, staleTime: Kept, gcTime: Kept, retry: false });

  return wanted ? (query.data ?? null) : null;
}
