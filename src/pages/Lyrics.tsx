import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { usePlayer } from '../context/PlayerContext';
import { ChevronDownIcon } from '../components/Icons';
import { fetchLyrics, searchLyricsManual } from '../services/lyrics';
import type { LyricLine } from '../services/lyrics';

function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function Lyrics({ onClose }: { onClose: () => void }) {
  const { currentTrack, currentTime, requestSeek } = usePlayer();
  const [offset, setOffset] = useState(0); // seconds
  const [lines, setLines] = useState<LyricLine[] | null>(null);
  const [plain, setPlain] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualArtist, setManualArtist] = useState('');
  const [showManual, setShowManual] = useState(false);
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const scrollerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!currentTrack) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    setLines(null);
    setPlain(null);
    setOffset(0);
    setShowManual(false);
    setManualTitle(currentTrack.title);
    setManualArtist(currentTrack.artist || currentTrack.channelTitle || '');
    fetchLyrics(currentTrack.title, currentTrack.artist || currentTrack.channelTitle || '')
      .then((res) => {
        if (cancelled) return;
        if (!res) {
          setLines(null);
          setPlain(null);
          setError('No lyrics found for this song.');
          setShowManual(true);
          return;
        }
        setLines(res.synced);
        setPlain(res.plain);
        if (!res.synced && res.plain) {
          // plain only
        }
        if (!res.synced && !res.plain) {
          setError('No lyrics found for this song.');
          setShowManual(true);
        }
      })
      .catch((e: any) => {
        if (cancelled) return;
        setError(e?.message || 'Could not load lyrics.');
        setShowManual(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [currentTrack?.id, currentTrack?.title, currentTrack?.artist, currentTrack?.channelTitle]);

  const effectiveTime = currentTime - offset;

  const activeIndex = useMemo(() => {
    if (!lines || lines.length === 0) return -1;
    let idx = -1;
    for (let i = 0; i < lines.length; i++) {
      if (effectiveTime >= lines[i].time) idx = i;
      else break;
    }
    return idx;
  }, [effectiveTime, lines]);

  useEffect(() => {
    if (activeRef.current && scrollerRef.current) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex]);

  const onManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const res = await searchLyricsManual(manualTitle, manualArtist);
      if (!res || (!res.synced && !res.plain)) {
        setLines(null);
        setPlain(null);
        setError('No lyrics found for that search. Try a different title or artist.');
        setShowManual(true);
        return;
      }
      setLines(res.synced);
      setPlain(res.plain);
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Could not load lyrics.');
    } finally {
      setLoading(false);
    }
  };

  if (!currentTrack) return null;

  const renderLine = (text: string, index: number) => {
    const isActive = index === activeIndex;
    if (!isActive || !lines) return <span className="lyric-text">{text}</span>;

    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return <span className="lyric-text">{text || '♪'}</span>;
    const lineStart = lines[index].time;
    const lineEnd = lines[index + 1]?.time ?? lineStart + 4;
    const lineDur = Math.max(0.8, lineEnd - lineStart);
    const elapsed = Math.max(0, effectiveTime - lineStart);
    const progress = Math.min(1, elapsed / lineDur);
    const wordProgress = progress * words.length;

    return (
      <span className="lyric-words">
        {words.map((word, wi) => {
          const local = Math.min(1, Math.max(0, wordProgress - wi));
          const pct = Math.round(local * 100);
          return (
            <span
              key={wi}
              className="lyric-word"
              style={{
                backgroundImage: `linear-gradient(90deg, #5a3d62 ${pct}%, rgba(90,61,98,0.28) ${pct}%)`,
              }}
            >
              {word}
              {wi < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </span>
    );
  };

  const hasSynced = !!lines && lines.length > 0;
  const hasPlainOnly = !hasSynced && !!plain;

  return (
    <motion.div
      className="lyrics-overlay"
      initial={{ y: '100%' }}
      animate={{ y: 0 }}
      exit={{ y: '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
    >
      <div className="np-ambient np-ambient-a" />
      <div className="np-ambient np-ambient-b" />

      <div className="lyrics-inner">
        <div className="lyrics-top">
          <div className="np-header">
            <button className="icon-btn plain glass-btn" onClick={onClose} aria-label="Close lyrics">
              <ChevronDownIcon />
            </button>
            <div className="np-header-center">
              <p className="np-header-label">Lyrics</p>
              <p className="np-header-source">{currentTrack.title}</p>
            </div>
            <div style={{ width: 40 }} />
          </div>

          {/* Spacer for global video player */}
          <div className="lyrics-video-slot" aria-hidden="true" />
        </div>

        <div className="lyrics-toolbar">
          <div className="lyrics-offset">
            <button className="pill glass-pill-btn" onClick={() => setOffset((o) => +(o - 0.5).toFixed(1))}>-0.5s</button>
            <span className="lyrics-offset-label">
              {offset === 0 ? 'On time' : offset > 0 ? `+${offset.toFixed(1)}s` : `${offset.toFixed(1)}s`}
            </span>
            <button className="pill glass-pill-btn" onClick={() => setOffset((o) => +(o + 0.5).toFixed(1))}>+0.5s</button>
          </div>
          <button className="pill glass-pill-btn" onClick={() => setShowManual((s) => !s)}>
            {showManual ? 'Hide search' : 'Find lyrics'}
          </button>
        </div>

        {showManual && (
          <form className="lyrics-manual glass" onSubmit={onManualSearch}>
            <input
              className="lyrics-manual-input"
              placeholder="Song title"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
            />
            <input
              className="lyrics-manual-input"
              placeholder="Artist"
              value={manualArtist}
              onChange={(e) => setManualArtist(e.target.value)}
            />
            <button type="submit" className="search-submit" disabled={loading}>
              {loading ? '...' : 'Search'}
            </button>
          </form>
        )}

        <div className="lyrics-scroller" ref={scrollerRef}>
          {loading && (
            <div className="lyrics-empty">
              <p className="lyrics-empty-title">Finding lyrics...</p>
              <p className="lyrics-empty-text">Looking on LRCLIB for this song.</p>
            </div>
          )}

          {!loading && error && !hasSynced && !hasPlainOnly && (
            <div className="lyrics-empty">
              <p className="lyrics-empty-title">No lyrics found</p>
              <p className="lyrics-empty-text">{error}</p>
              <p className="lyrics-empty-text" style={{ marginTop: 8 }}>Tip: use “Find lyrics” to search manually.</p>
            </div>
          )}

          {!loading && hasSynced && (
            <div className="lyrics-lines">
              {lines!.map((line, i) => {
                const isActive = i === activeIndex;
                const distance = activeIndex >= 0 ? Math.abs(i - activeIndex) : 0;
                const isNear = distance <= 2;
                return (
                  <button
                    key={`${i}-${line.time}-${line.text.slice(0, 10)}`}
                    ref={isActive ? activeRef : null}
                    className={`lyric-line ${isActive ? 'active' : ''} ${!isActive ? 'inactive' : ''} ${isNear ? 'near' : ''}`}
                    onClick={() => requestSeek(line.time + offset)}
                  >
                    {renderLine(line.text, i)}
                  </button>
                );
              })}
              <div className="lyrics-bottom-pad" />
            </div>
          )}

          {!loading && hasPlainOnly && (
            <div className="lyrics-plain">
              <p className="lyrics-plain-note">Synced lyrics weren't available. Showing plain lyrics.</p>
              {plain!.split(/\r?\n/).map((line, i) => (
                <p key={i} className={`lyrics-plain-line ${line.trim() ? '' : 'blank'}`}>{line || ' '}</p>
              ))}
              <div className="lyrics-bottom-pad" />
            </div>
          )}
        </div>

        <div className="lyrics-footnote">
          <span className="lyrics-time">{formatTime(currentTime)}</span>
          <span className="lyrics-source-note">Lyrics from LRCLIB</span>
        </div>
      </div>
    </motion.div>
  );
}
