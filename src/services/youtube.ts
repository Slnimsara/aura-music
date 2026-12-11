import type { Track } from '../types';

const API_KEY = import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined;
const SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';
const CACHE_PREFIX = 'aura_search_';
const CACHE_TTL_MS = 1000 * 60 * 30; // 30 minutes

type CacheEntry = { ts: number; items: Track[] };

function getCache(query: string): Track[] | null {
  try {
    const raw = localStorage.getItem(CACHE_PREFIX + query.toLowerCase().trim());
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry;
    if (Date.now() - parsed.ts > CACHE_TTL_MS) return null;
    return parsed.items;
  } catch {
    return null;
  }
}

function setCache(query: string, items: Track[]) {
  try {
    localStorage.setItem(
      CACHE_PREFIX + query.toLowerCase().trim(),
      JSON.stringify({ ts: Date.now(), items } satisfies CacheEntry),
    );
  } catch {
    // ignore storage errors
  }
}

export function parseIsoDurationToSeconds(iso: string): number {
  // PT#H#M#S
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return 0;
  const h = parseInt(m[1] || '0', 10);
  const min = parseInt(m[2] || '0', 10);
  const s = parseInt(m[3] || '0', 10);
  return h * 3600 + min * 60 + s;
}

export function formatDuration(sec: number): string {
  if (!sec || sec <= 0) return '';
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  if (h > 0) return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function decodeHtml(text: string): string {
  const el = document.createElement('textarea');
  el.innerHTML = text;
  return el.value;
}

export class YouTubeSearchError extends Error {
  code: 'NO_KEY' | 'QUOTA' | 'NETWORK' | 'API' | 'NO_RESULTS';
  constructor(code: YouTubeSearchError['code'], message: string) {
    super(message);
    this.code = code;
  }
}

export async function searchYouTubeMusic(query: string): Promise<Track[]> {
  const q = query.trim();
  if (!q) return [];

  if (!API_KEY) {
    throw new YouTubeSearchError(
      'NO_KEY',
      'Missing YouTube API key. Add VITE_YOUTUBE_API_KEY to your .env file and restart the app.',
    );
  }

  const cached = getCache(q);
  if (cached) return cached;

  if (!navigator.onLine) {
    throw new YouTubeSearchError('NETWORK', 'No internet connection. Check your connection and try again.');
  }

  const params = new URLSearchParams({
    part: 'snippet',
    type: 'video',
    videoCategoryId: '10',
    videoEmbeddable: 'true',
    maxResults: '15',
    q,
    key: API_KEY,
    safeSearch: 'none',
  });

  let res: Response;
  try {
    res = await fetch(`${SEARCH_URL}?${params.toString()}`);
  } catch {
    throw new YouTubeSearchError('NETWORK', 'Could not reach YouTube. Check your internet connection and try again.');
  }

  if (!res.ok) {
    let reason = '';
    try {
      const err = await res.json();
      reason = err?.error?.errors?.[0]?.reason || err?.error?.message || '';
    } catch {
      // ignore
    }
    if (res.status === 403 && /quota/i.test(reason + ' ' + res.statusText)) {
      throw new YouTubeSearchError('QUOTA', 'YouTube quota limit reached for today. Try again later.');
    }
    if (res.status === 403 && /quotaExceeded|dailyLimitExceeded/i.test(reason)) {
      throw new YouTubeSearchError('QUOTA', 'YouTube quota limit reached for today. Try again later.');
    }
    if (res.status === 403) {
      throw new YouTubeSearchError('QUOTA', `YouTube blocked the request (quota or key limit). ${reason ? `Details: ${reason}` : ''}`.trim());
    }
    throw new YouTubeSearchError('API', `YouTube search failed (${res.status}). ${reason ? `Details: ${reason}` : 'Please try again.'}`);
  }

  const data = await res.json();
  const items = Array.isArray(data.items) ? data.items : [];
  const ids: string[] = items
    .map((it: any) => it?.id?.videoId)
    .filter((v: any) => typeof v === 'string');

  if (ids.length === 0) {
    setCache(q, []);
    return [];
  }

  // Fetch durations via videos endpoint
  const durationMap = new Map<string, number>();
  try {
    const vParams = new URLSearchParams({
      part: 'contentDetails,status',
      id: ids.join(','),
      key: API_KEY,
    });
    const vRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?${vParams.toString()}`);
    if (vRes.ok) {
      const vData = await vRes.json();
      for (const v of vData.items || []) {
        const dur = parseIsoDurationToSeconds(v?.contentDetails?.duration || '');
        const embeddable = v?.status?.embeddable;
        if (embeddable === false) continue; // skip non-embeddable
        durationMap.set(v.id, dur);
      }
    }
  } catch {
    // durations optional; continue without
  }

  const tracks: Track[] = items
    .map((it: any) => {
      const videoId = it?.id?.videoId as string;
      if (!videoId) return null;
      // If videos endpoint returned data and this id is missing due to non-embeddable, skip.
      // If duration map is empty (videos call failed), keep it.
      if (durationMap.size > 0 && !durationMap.has(videoId)) {
        // could be non-embeddable; skip
        return null;
      }
      const sec = durationMap.get(videoId) || 0;
      const rawTitle = decodeHtml(it?.snippet?.title || 'Untitled');
      const rawChannel = decodeHtml(it?.snippet?.channelTitle || 'Unknown artist');
      const title = rawTitle
        .replace(/\s*[\(\[][^\)\]]*(official|video|audio|lyrics|lyric|mv|visualizer|hd|4k|remaster|remastered|live)[^\)\]]*[\)\]]/gi, ' ')
        .replace(/\b(official\s+music\s+video|official\s+video|official\s+audio|music\s+video|lyric\s+video|lyrics\s+video|visualizer)\b/gi, ' ')
        .replace(/\s+/g, ' ').trim() || rawTitle;
      const channelTitle = rawChannel.replace(/\s*-\s*Topic$/i,'').replace(/VEVO$/i,'').replace(/\bVEVO\b/gi,'').trim() || rawChannel;
      return {
        id: videoId,
        videoId,
        title,
        artist: channelTitle,
        channelTitle,
        thumbnail: it?.snippet?.thumbnails?.medium?.url || it?.snippet?.thumbnails?.default?.url || `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        duration: sec ? formatDuration(sec) : '—',
        durationSec: sec,
      } as Track;
    })
    .filter(Boolean) as Track[];

  setCache(q, tracks);
  return tracks;
}

export async function fetchTrendingMusic(): Promise<Track[]> {
  if (!API_KEY) return [];
  const cacheKey = 'aura_trending_LK';
  try {
    const raw = localStorage.getItem(cacheKey);
    if (raw) {
      const p = JSON.parse(raw);
      if (Date.now() - p.ts < 1000 * 60 * 60 * 6) return p.items;
    }
  } catch {}

  const run = async (regionCode: string) => {
    const params = new URLSearchParams({
      part: 'snippet,contentDetails,statistics',
      chart: 'mostPopular',
      videoCategoryId: '10',
      maxResults: '10',
      regionCode,
      key: API_KEY!,
    });
    const res = await fetch(`https://www.googleapis.com/youtube/v3/videos?${params.toString()}`);
    if (!res.ok) throw new Error('trending failed');
    const data = await res.json();
    return (data.items || []).map((it: any) => {
      const videoId = it.id;
      const title = decodeHtml(it?.snippet?.title || 'Untitled')
        .replace(/\s*[\(\[][^)\]]*(official|video|audio|lyrics|lyric|mv|hd|4k|remaster|live)[^)\]]*[\)\]]/gi,' ')
        .replace(/\s+/g,' ').trim();
      const channel = decodeHtml(it?.snippet?.channelTitle || '').replace(/\s*-\s*Topic$/i,'').replace(/VEVO$/i,'').trim();
      const sec = parseIsoDurationToSeconds(it?.contentDetails?.duration || '');
      return {
        id: videoId, videoId, title, artist: channel, channelTitle: channel,
        thumbnail: it?.snippet?.thumbnails?.medium?.url || `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`,
        duration: sec ? formatDuration(sec) : '—',
        durationSec: sec,
      } as Track;
    });
  };

  try {
    let items = await run('LK');
    if (!items.length) items = await run('US');
    try { localStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), items })); } catch {}
    return items;
  } catch {
    try { return await run('US'); } catch { return []; }
  }
}
