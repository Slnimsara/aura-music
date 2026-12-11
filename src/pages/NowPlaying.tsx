import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import SafeLyricPlayer from '../components/SafeLyricPlayer';
import { usePlayer } from '../context/PlayerContext';
import { useSettings } from '../context/SettingsContext';
import {
  ChevronDownIcon,
  HeartIcon,
  LyricsIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  PrevIcon,
  RepeatIcon,
  ShuffleIcon,
} from '../components/Icons';
import YouTubePlayerFrame from '../components/YouTubePlayerFrame';
import { cleanDisplayText, fetchLyrics, searchLyricsManual, toAMLLLines, loadManualLyrics, saveManualLyrics, parseManualLyrics } from '../services/lyrics';
import type { LyricLine } from '../services/lyrics';

function formatTime(sec: number) {
  if (!isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export default function NowPlaying({ open, onClose }: { open: boolean; onClose: () => void }) {
  const {
    currentTrack, isPlaying, togglePlay, playNext, playPrev,
    currentTime, duration, requestSeek, shuffle, toggleShuffle,
    repeat, cycleRepeat, isFavorite, toggleFavorite, playerError,
  } = usePlayer();
  const { settings } = useSettings();

  const [showLyrics, setShowLyrics] = useState(false);
  const [offset, setOffset] = useState(0);
  const [lines, setLines] = useState<LyricLine[] | null>(null);
  const [plain, setPlain] = useState<string | null>(null);
  const [lyricsLoading, setLyricsLoading] = useState(false);
  const [lyricsError, setLyricsError] = useState<string | null>(null);
  const [manualTitle, setManualTitle] = useState('');
  const [manualArtist, setManualArtist] = useState('');
  const [showManual, setShowManual] = useState(false);
  const [amllFailed, setAmllFailed] = useState(false);

  // rAF interpolated time for smooth lyrics (ms)
  const [smoothMs, setSmoothMs] = useState(0);
  const rafRef = useRef<number | null>(null);
  const baseTimeRef = useRef({ t: 0, at: performance.now() });
  const [isSeeking, setIsSeeking] = useState(false);
  const seekTimeoutRef = useRef<number | null>(null);

  // Sync base time from YouTube reported time
  useEffect(() => {
    baseTimeRef.current = { t: currentTime, at: performance.now() };
    // mark seek-like resync when time jumps a lot
    setSmoothMs(Math.round((currentTime - offset) * 1000));
  }, [currentTime, offset]);

  // resync on play/pause
  useEffect(() => {
    baseTimeRef.current = { t: currentTime, at: performance.now() };
  }, [isPlaying]);

  // rAF loop
  useEffect(() => {
    const tick = () => {
      const base = baseTimeRef.current;
      const elapsed = isPlaying ? (performance.now() - base.at) / 1000 : 0;
      const t = Math.max(0, base.t + elapsed - offset);
      setSmoothMs(Math.round(t * 1000));
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [isPlaying, offset, currentTime]);

  // mark seeking when requestSeek happens (we hook by watching currentTime jumps via prop change)
  const handleSeek = (time: number) => {
    setIsSeeking(true);
    requestSeek(time);
    baseTimeRef.current = { t: time, at: performance.now() };
    if (seekTimeoutRef.current) window.clearTimeout(seekTimeoutRef.current);
    seekTimeoutRef.current = window.setTimeout(() => setIsSeeking(false), 150);
  };

  const [pasteText, setPasteText] = useState('');

  // Fetch lyrics
  useEffect(() => {
    if (!currentTrack) return;
    let cancelled = false;
    setOffset(0);
    setShowManual(false);
    setPasteText('');
    setManualTitle(cleanDisplayText(currentTrack.title));
    setManualArtist(cleanDisplayText(currentTrack.artist || currentTrack.channelTitle || ''));

    // saved manual lyrics first
    const saved = loadManualLyrics(currentTrack.id);
    if (saved) {
      const parsed = parseManualLyrics(saved);
      if (parsed) {
        setLines(parsed.synced); setPlain(parsed.plain); setLyricsError(null); setLyricsLoading(false);
        return;
      }
    }

    if (settings.captionsOnly) {
      setLines(null);
      setPlain(null);
      setLyricsError('Captions-only mode is on. LRCLIB lyrics are not loaded. You can paste lyrics below.');
      setLyricsLoading(false);
      setShowManual(true);
      return;
    }

    setLyricsLoading(true);
    setLyricsError(null);
    setLines(null);
    setPlain(null);

    fetchLyrics(currentTrack.title, currentTrack.artist || currentTrack.channelTitle || '', currentTrack.durationSec)
      .then((res) => {
        if (cancelled) return;
        if (!res || (!res.synced && !res.plain)) {
          setLyricsError('No lyrics found for this song. You can search manually or paste lyrics.');
          setShowManual(true);
          return;
        }
        setLines(res.synced);
        setPlain(res.plain);
        if (!res.synced && res.plain) setLyricsError('Only plain lyrics were found (no sync).');
      })
      .catch((e: any) => {
        if (cancelled) return;
        setLyricsError(e?.message || 'Could not load lyrics.');
        setShowManual(true);
      })
      .finally(() => { if (!cancelled) setLyricsLoading(false); });

    return () => { cancelled = true; };
  }, [currentTrack?.id, settings.captionsOnly]);

  const onManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    setLyricsLoading(true);
    setLyricsError(null);
    try {
      const res = await searchLyricsManual(manualTitle, manualArtist, currentTrack?.durationSec);
      if (!res || (!res.synced && !res.plain)) {
        setLines(null); setPlain(null);
        setLyricsError('No lyrics found for that search. Try pasting lyrics below.');
        setShowManual(true);
        return;
      }
      setLines(res.synced);
      setPlain(res.plain);
      if (currentTrack) {
        // save fetched result as manual cache? no, keep auto; but allow manual save via paste.
      }
      if (!res.synced && res.plain) setLyricsError('Only plain lyrics were found (no sync).');
      else setLyricsError(null);
    } catch (err: any) {
      setLyricsError(err?.message || 'Could not load lyrics.');
    } finally {
      setLyricsLoading(false);
    }
  };

  if (!currentTrack) return null;
  const fav = isFavorite(currentTrack.id);
  const progress = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const title = cleanDisplayText(currentTrack.title) || currentTrack.title;
  const artist = cleanDisplayText(currentTrack.artist || currentTrack.channelTitle) || currentTrack.artist;

  const amllLines = useMemo(() => (lines ? toAMLLLines(lines) : []), [lines]);
  const useAmll = settings.lyricsAnim === 'apple' && !amllFailed && amllLines.length > 0;
  const simpleMode = settings.lyricsAnim === 'simple' || (settings.lyricsAnim === 'apple' && amllFailed);

  return (
    <motion.div
      className={`now-playing-overlay ${open ? 'is-open' : 'is-closed'}`}
      initial={false}
      animate={{ y: open ? 0 : '100%' }}
      transition={{ type: 'spring', stiffness: 320, damping: 32 }}
      aria-hidden={!open}
    >
      <div className="np-ambient np-ambient-a" />
      <div className="np-ambient np-ambient-b" />

      <div className="np-inner np-inner-compact">
        <div className="np-header">
          <button className="icon-btn plain glass-btn" onClick={onClose} aria-label="Close now playing">
            <ChevronDownIcon />
          </button>
          <div className="np-header-center">
            <p className="np-header-label">Playing from</p>
            <p className="np-header-source">YouTube</p>
          </div>
          <button className={`icon-btn plain glass-btn ${showLyrics ? 'active' : ''}`} onClick={() => setShowLyrics(s => !s)} aria-label="Lyrics">
            <LyricsIcon />
          </button>
        </div>

        <div className="np-video-area np-video-area-16x9">
          <div className={`np-video-slot-16x9 ${settings.showVideo && !currentTrack.localUrl ? '' : 'music-only'}`}>
            {currentTrack.localUrl ? (
              <div className="local-audio-wrap">
                <img src={currentTrack.thumbnail} alt="" className="video-off-art-img" />
                <audio src={currentTrack.localUrl} controls autoPlay style={{width:'90%', position:'absolute', left:'5%', bottom:'12px', zIndex:3}} />
                <div className="video-off-art-label">Local audio</div>
              </div>
            ) : (
              <>
                <YouTubePlayerFrame active={true} />
                {!settings.showVideo && (
                  <div className="video-off-art">
                    <img src={currentTrack.thumbnail} alt="" className="video-off-art-img" />
                    <div className="video-off-art-label">Music mode (video hidden)</div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {playerError && <div className="player-error-banner">{playerError}</div>}

        <div className="np-meta-row compact">
          <div className="np-meta">
            <h2 className="np-title np-title-compact">{title}</h2>
            <p className="np-artist">{artist}</p>
          </div>
          <button className={`icon-btn glass-btn ${fav ? 'active' : ''}`} onClick={() => toggleFavorite(currentTrack)} aria-label="Favorite">
            <HeartIcon filled={fav} />
          </button>
        </div>

        {!showLyrics && (
          <>
            <div className="np-progress">
              <div className="np-progress-track">
                <div className="np-progress-fill" style={{ width: `${progress}%` }} />
                <input className="np-range" type="range" min={0} max={duration || 0} value={Math.min(currentTime, duration || 0)} onChange={(e) => handleSeek(Number(e.target.value))} aria-label="Seek" />
              </div>
              <div className="np-times">
                <span>{formatTime(currentTime)}</span>
                <span>{formatTime(duration)}</span>
              </div>
            </div>

            <div className="np-controls compact">
              <button className={`np-secondary glass-btn ${shuffle ? 'active' : ''}`} onClick={toggleShuffle} aria-label="Shuffle"><ShuffleIcon size={22} /></button>
              <button className="np-skip glass-btn" onClick={playPrev} aria-label="Previous"><PrevIcon size={26} /></button>
              <button className="np-play" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'}>{isPlaying ? <PauseIcon size={30} /> : <PlayIcon size={30} />}</button>
              <button className="np-skip glass-btn" onClick={playNext} aria-label="Next"><NextIcon size={26} /></button>
              <button className={`np-secondary glass-btn ${repeat !== 'off' ? 'active' : ''}`} onClick={cycleRepeat} aria-label="Repeat">
                <RepeatIcon size={22} />
                {repeat === 'one' && <span className="np-repeat-one">1</span>}
              </button>
            </div>

            <button className="np-lyrics-btn glass-pill-btn" onClick={() => setShowLyrics(true)}>
              <LyricsIcon size={18} />
              <span>Lyrics</span>
            </button>
          </>
        )}

        {showLyrics && (
          <div className="lyrics-panel">
            <div className="lyrics-toolbar">
              <div className="lyrics-offset">
                <button className="pill glass-pill-btn" onClick={() => setOffset((o) => +(o - 0.5).toFixed(1))}>-0.5s</button>
                <span className="lyrics-offset-label">{offset === 0 ? 'On time' : `${offset > 0 ? '+' : ''}${offset.toFixed(1)}s`}</span>
                <button className="pill glass-pill-btn" onClick={() => setOffset((o) => +(o + 0.5).toFixed(1))}>+0.5s</button>
              </div>
              <button className="pill glass-pill-btn" onClick={() => setShowManual(s => !s)}>{showManual ? 'Hide' : 'Find lyrics'}</button>
            </div>

            {showManual && (
              <form className="lyrics-manual glass" onSubmit={onManualSearch}>
                <input className="lyrics-manual-input" placeholder="Song title" value={manualTitle} onChange={(e) => setManualTitle(e.target.value)} />
                <input className="lyrics-manual-input" placeholder="Artist" value={manualArtist} onChange={(e) => setManualArtist(e.target.value)} />
                <button type="submit" className="search-submit" disabled={lyricsLoading}>{lyricsLoading ? '...' : 'Search'}</button>
                <textarea className="lyrics-manual-input" placeholder="Or paste lyrics / LRC here" value={pasteText} onChange={(e)=>setPasteText(e.target.value)} rows={4} />
                <button type="button" className="search-submit" onClick={() => {
                  if (!currentTrack || !pasteText.trim()) return;
                  saveManualLyrics(currentTrack.id, pasteText);
                  const parsed = parseManualLyrics(pasteText);
                  if (parsed) { setLines(parsed.synced); setPlain(parsed.plain); setLyricsError(null); }
                }}>Save pasted lyrics</button>
              </form>
            )}

            <div className="lyrics-panel-body">
              {lyricsLoading && <div className="lyrics-empty"><p className="lyrics-empty-title">Finding lyrics...</p><p className="lyrics-empty-text">Looking on LRCLIB.</p></div>}
              {!lyricsLoading && lyricsError && !lines && !plain && (
                <div className="lyrics-empty">
                  <p className="lyrics-empty-title">No lyrics found</p>
                  <p className="lyrics-empty-text">{lyricsError}</p>
                </div>
              )}
              {!lyricsLoading && useAmll && (
                <div className="amll-wrap" style={{ fontSize: settings.lyricsSize === 'small' ? 14 : settings.lyricsSize === 'large' ? 20 : 17 }}>
                  <SafeLyricPlayer
                    lyricLines={amllLines as any}
                    currentTime={smoothMs}
                    playing={isPlaying}
                    isSeeking={isSeeking}
                    onLineClick={(line: any) => { if (line?.startTime != null) handleSeek(line.startTime / 1000 + offset); }}
                    onFail={() => setAmllFailed(true)}
                  />
                </div>
              )}
              {!lyricsLoading && !useAmll && lines && lines.length > 0 && (
                <SimpleLyrics lines={lines} currentMs={smoothMs} onSeek={(t) => handleSeek(t + offset)} simple={simpleMode} />
              )}
              {!lyricsLoading && !lines && plain && (
                <div className="lyrics-plain">
                  <p className="lyrics-plain-note">Plain lyrics (no sync).</p>
                  {plain.split(/\r?\n/).map((l, i) => <p key={i} className={`lyrics-plain-line ${l.trim() ? '' : 'blank'}`}>{l || ' '}</p>)}
                </div>
              )}
            </div>

            <div className="np-mini-controls">
              <button className="np-skip glass-btn" onClick={playPrev} aria-label="Previous"><PrevIcon size={22} /></button>
              <button className="np-play small" onClick={togglePlay} aria-label={isPlaying ? 'Pause' : 'Play'}>{isPlaying ? <PauseIcon size={24} /> : <PlayIcon size={24} />}</button>
              <button className="np-skip glass-btn" onClick={playNext} aria-label="Next"><NextIcon size={22} /></button>
              <span className="lyrics-time-mini">{formatTime(currentTime)}</span>
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}

function SimpleLyrics({ lines, currentMs, onSeek, simple }: { lines: LyricLine[]; currentMs: number; onSeek: (sec: number) => void; simple: boolean }) {
  const activeRef = useRef<HTMLButtonElement | null>(null);
  const t = currentMs / 1000;
  const activeIndex = useMemo(() => {
    let idx = -1;
    for (let i = 0; i < lines.length; i++) { if (t >= lines[i].time) idx = i; else break; }
    return idx;
  }, [t, lines]);
  useEffect(() => { activeRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, [activeIndex]);
  return (
    <div className={`lyrics-lines ${simple ? 'simple' : ''}`}>
      {lines.map((line, i) => {
        const isActive = i === activeIndex;
        const dist = activeIndex >= 0 ? Math.abs(i - activeIndex) : 99;
        return (
          <button key={i} ref={isActive ? activeRef : null} className={`lyric-line ${isActive ? 'active' : ''} ${!isActive ? 'inactive' : ''} ${dist <= 2 ? 'near' : ''}`}
            onClick={() => onSeek(line.time)}>
            <span className="lyric-text">{line.text || '♪'}</span>
          </button>
        );
      })}
      <div className="lyrics-bottom-pad" />
    </div>
  );
}
