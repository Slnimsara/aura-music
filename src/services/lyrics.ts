export type LyricLine = {
  time: number; // seconds
  text: string;
};

export type LyricsResult = {
  synced: LyricLine[] | null;
  plain: string | null;
  source: 'lrclib' | 'manual';
};

const MANUAL_KEY = 'aura_lyrics_manual_';
export function saveManualLyrics(trackId: string, lrcOrText: string) {
  try { localStorage.setItem(MANUAL_KEY + trackId, lrcOrText); } catch {}
}
export function loadManualLyrics(trackId: string): string | null {
  try { return localStorage.getItem(MANUAL_KEY + trackId); } catch { return null; }
}
export function parseManualLyrics(text: string): LyricsResult | null {
  const synced = parseLrc(text);
  if (synced.length > 0) return { synced, plain: text.trim(), source: 'manual' };
  if (text.trim()) return { synced: null, plain: text.trim(), source: 'manual' };
  return null;
}

function cleanTitle(raw: string): string {
  let t = raw;
  t = t.replace(/_/g, ' ');
  t = t.replace(/\s*[\(\[]([^\)\]]*?)(official|video|audio|lyrics|lyric|mv|visualizer|hd|4k|remaster|remastered|live|prod\.|ft\.?|feat\.?)[^\)\]]*[\)\]]/gi, ' ');
  t = t.replace(/\b(official\s+music\s+video|official\s+video|official\s+audio|music\s+video|lyric\s+video|lyrics\s+video|visualizer|audio|hd|4k|remastered\s*\d*|remaster\s*\d*)\b/gi, ' ');
  t = t.replace(/[|•·–—]+/g, ' ');
  t = t.replace(/\s+/g, ' ').trim();
  return t;
}

export function cleanDisplayText(raw: string): string {
  return raw
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/\bVEVO\b/gi, '')
    .replace(/\s*[\(\[][^\)\]]*(official|video|audio|lyrics|lyric|mv|visualizer|hd|4k|remaster|remastered|live)[^\)\]]*[\)\]]/gi, ' ')
    .replace(/\b(official\s+music\s+video|official\s+video|official\s+audio|music\s+video|lyric\s+video|lyrics\s+video|visualizer)\b/gi, ' ')
    .replace(/[|•·–—]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractArtistAndTitle(title: string, artist: string): { title: string; artist: string } {
  let clean = cleanTitle(title);
  let art = artist || '';
  // remove " - Topic" style channel names and VEVO
  art = art.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').replace(/\bVEVO\b/gi, '').trim();
  // common separators "Artist - Title"
  const parts = clean.split(/\s+[-–—]\s+/);
  if (parts.length >= 2) {
    // If artist is unknown or matches first part, split
    const left = parts[0].trim();
    const right = parts.slice(1).join(' - ').trim();
    if (!art || left.toLowerCase() === art.toLowerCase() || art.toLowerCase().includes(left.toLowerCase())) {
      art = left;
      clean = right;
    } else {
      // sometimes it's Title - Artist
      if (right.toLowerCase() === art.toLowerCase()) {
        clean = left;
      } else {
        clean = right;
      }
    }
  }
  // remove feat from title for search (keep it simple)
  clean = clean.replace(/\s*(ft\.?|feat\.?|featuring)\s+.*$/i, '').trim();
  clean = clean.replace(/\s+/g, ' ').trim();
  return { title: clean || title.trim(), artist: art };
}

function parseLrc(lrc: string): LyricLine[] {
  const lines: LyricLine[] = [];
  for (const raw of lrc.split(/\r?\n/)) {
    // match multiple timestamps like [00:12.34][00:56.78] text
    const times = [...raw.matchAll(/\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g)];
    if (times.length === 0) continue;
    const text = raw.replace(/\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g, '').trim();
    for (const m of times) {
      const min = parseInt(m[1], 10);
      const sec = parseInt(m[2], 10);
      const fracStr = m[3] || '0';
      const frac = parseInt(fracStr, 10) / (fracStr.length === 3 ? 1000 : 100);
      lines.push({ time: min * 60 + sec + frac, text: text || '♪' });
    }
  }
  lines.sort((a, b) => a.time - b.time);
  // remove consecutive duplicates
  return lines.filter((l, i) => !(i > 0 && l.time === lines[i - 1].time && l.text === lines[i - 1].text));
}

function norm(s: string) { return (s || '').toLowerCase().replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim(); }

function scoreItem(item: any, title: string, artist: string, durationSec?: number) {
  const itTitle = norm(item?.trackName || item?.name || '');
  const itArtist = norm(item?.artistName || '');
  const wantTitle = norm(title);
  const wantArtist = norm(artist);
  let score = 0;
  if (wantTitle && itTitle === wantTitle) score += 6;
  else if (wantTitle && (itTitle.includes(wantTitle) || wantTitle.includes(itTitle))) score += 3;
  else if (wantTitle) {
    // word overlap
    const tw = new Set(wantTitle.split(' ').filter(Boolean));
    const iw = new Set(itTitle.split(' ').filter(Boolean));
    let overlap = 0;
    tw.forEach(w => { if (iw.has(w)) overlap++; });
    if (overlap > 0 && overlap >= Math.min(tw.size, iw.size)) score += 2;
  }
  if (wantArtist && itArtist && (itArtist.includes(wantArtist) || wantArtist.includes(itArtist) || itArtist === wantArtist)) score += 3;
  if (durationSec && item?.duration) {
    const diff = Math.abs(Number(item.duration) - durationSec);
    if (diff <= 2) score += 4;
    else if (diff <= 6) score += 2;
    else if (diff <= 15) score += 1;
    else if (diff > 30) score -= 3;
  }
  if (item?.syncedLyrics) score += 1;
  if (item?.plainLyrics) score += 0.5;
  return score;
}

function pickBest(list: any[], title: string, artist: string, durationSec?: number): any | null {
  if (!Array.isArray(list) || list.length === 0) return null;
  const scored = list.map(item => ({ item, score: scoreItem(item, title, artist, durationSec) }))
    .sort((a,b)=>b.score-a.score);
  const best = scored[0];
  if (!best) return null;
  // If duration is known, require closer confidence; otherwise be a bit lenient for exact-ish title matches
  const minScore = durationSec ? 4 : 3;
  if (best.score < minScore) return null;
  // avoid clearly wrong title
  const wantTitle = norm(title);
  const itTitle = norm(best.item?.trackName || '');
  if (wantTitle && itTitle && !itTitle.includes(wantTitle) && !wantTitle.includes(itTitle)) {
    const tw = wantTitle.split(' ').filter(Boolean);
    const overlap = tw.filter(w => itTitle.includes(w)).length;
    if (overlap < Math.ceil(tw.length / 2)) return null;
  }
  return best.item;
}

async function fetchJson(url: string) {
  const r = await fetch(url, { headers: { 'Accept': 'application/json', 'User-Agent': 'AuraMusic/1.0' } });
  if (!r.ok) return null;
  return await r.json();
}

export async function fetchLyrics(trackTitle: string, trackArtist: string, durationSec?: number): Promise<LyricsResult | null> {
  const { title, artist } = extractArtistAndTitle(trackTitle, trackArtist);
  const t = title.trim();
  const a = artist.trim();

  // 1) Exact get with artist + title (+ duration)
  if (t && a) {
    const params = new URLSearchParams({ track_name: t, artist_name: a });
    if (durationSec) params.set('duration', String(Math.round(durationSec)));
    const got = await fetchJson(`https://lrclib.net/api/get?${params.toString()}`);
    if (got && (got.syncedLyrics || got.plainLyrics)) {
      const n = normalizeLrclib(got);
      if (n) return n;
    }
  }

  // 2) Exact get without duration
  if (t && a && durationSec) {
    const params = new URLSearchParams({ track_name: t, artist_name: a });
    const got = await fetchJson(`https://lrclib.net/api/get?${params.toString()}`);
    if (got && (got.syncedLyrics || got.plainLyrics)) {
      const n = normalizeLrclib(got);
      if (n) return n;
    }
  }

  // 3) Search by track_name + artist_name
  if (t && a) {
    const params = new URLSearchParams({ track_name: t, artist_name: a });
    const list = await fetchJson(`https://lrclib.net/api/search?${params.toString()}`);
    const best = pickBest(Array.isArray(list) ? list : [], t, a, durationSec);
    if (best) return normalizeLrclib(best);
  }

  // 4) Search by q = "title artist"
  if (t) {
    const q = [t, a].filter(Boolean).join(' ');
    const params = new URLSearchParams({ q });
    const list = await fetchJson(`https://lrclib.net/api/search?${params.toString()}`);
    const best = pickBest(Array.isArray(list) ? list : [], t, a, durationSec);
    if (best) return normalizeLrclib(best);
  }

  // 5) Search by title only
  if (t) {
    const params = new URLSearchParams({ q: t });
    const list = await fetchJson(`https://lrclib.net/api/search?${params.toString()}`);
    const best = pickBest(Array.isArray(list) ? list : [], t, '', durationSec);
    if (best) return normalizeLrclib(best);
  }

  return null;
}

export async function searchLyricsManual(trackName: string, artistName: string, durationSec?: number): Promise<LyricsResult | null> {
  const title = trackName.trim();
  const artist = artistName.trim();
  if (!title && !artist) return null;
  // try direct get first
  if (title && artist) {
    const params = new URLSearchParams({ track_name: title, artist_name: artist });
    const got = await fetchJson(`https://lrclib.net/api/get?${params.toString()}`);
    if (got && (got.syncedLyrics || got.plainLyrics)) {
      const n = normalizeLrclib(got);
      if (n) return n;
    }
  }
  const q = [title, artist].filter(Boolean).join(' ');
  const params = new URLSearchParams({ q });
  const list = await fetchJson(`https://lrclib.net/api/search?${params.toString()}`);
  const best = pickBest(Array.isArray(list) ? list : [], title, artist, durationSec);
  if (best) return normalizeLrclib(best);
  // last resort: return top synced result if any
  if (Array.isArray(list) && list.length > 0) {
    const withSynced = list.find((x:any)=>x?.syncedLyrics) || list[0];
    return normalizeLrclib(withSynced);
  }
  return null;
}


function normalizeLrclib(data: any): LyricsResult | null {
  if (!data) return null;
  const syncedRaw = typeof data.syncedLyrics === 'string' ? data.syncedLyrics : null;
  const plainRaw = typeof data.plainLyrics === 'string' ? data.plainLyrics : null;
  const synced = syncedRaw ? parseLrc(syncedRaw) : null;
  const plain = plainRaw && plainRaw.trim() ? plainRaw.trim() : null;
  if ((!synced || synced.length === 0) && !plain) return null;
  return { synced: synced && synced.length > 0 ? synced : null, plain, source: 'lrclib' };
}

export function toAMLLLines(lines: LyricLine[]): any[] {
  return lines.map((line, i) => {
    const startMs = Math.round(line.time * 1000);
    const next = lines[i + 1];
    const endMs = Math.max(startMs + 1200, Math.round(((next?.time ?? line.time + 4)) * 1000));
    const text = line.text || '♪';
    const words = text.trim().length === 0 ? [text] : text.split(/(\s+)/);
    // build word timings roughly across the line
    const tokens = words.filter(w => w.length > 0);
    const totalChars = Math.max(1, tokens.reduce((a, w) => a + w.length, 0));
    let cursor = startMs;
    const amllWords = tokens.map((w, wi) => {
      const dur = Math.max(20, Math.round(((endMs - startMs) * (w.length / totalChars))));
      const start = cursor;
      const end = wi === tokens.length - 1 ? endMs : Math.min(endMs, cursor + dur);
      cursor = end;
      return { word: w, startTime: start, endTime: end };
    });
    return {
      words: amllWords.length ? amllWords : [{ word: text, startTime: startMs, endTime: endMs }],
      translatedLyric: '',
      romanLyric: '',
      startTime: startMs,
      endTime: endMs,
      isBG: false,
      isDuet: false,
    };
  });
}
