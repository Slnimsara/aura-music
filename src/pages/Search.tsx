import { useState } from 'react';
import { SearchIcon } from '../components/Icons';
import { usePlayer } from '../context/PlayerContext';
import TrackRow from '../components/TrackRow';
import { searchYouTubeMusic, YouTubeSearchError } from '../services/youtube';
import type { Track } from '../types';

export default function Search({ onOpenNowPlaying, mode = 'video' }: { onOpenNowPlaying: () => void; mode?: 'video' | 'music' }) {
  const { playTrack } = usePlayer();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState('');
  const [results, setResults] = useState<Track[]>([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isMusic = mode === 'music';

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSubmitted(q);
    setHasSearched(true);
    setLoading(true);
    setError(null);
    try {
      const items = await searchYouTubeMusic(q);
      setResults(items);
    } catch (err: any) {
      if (err instanceof YouTubeSearchError) setError(err.message);
      else if (!navigator.onLine) setError('No internet connection. Check your connection and try again.');
      else setError(err?.message || 'Something went wrong while searching. Please try again.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const onPickLocal = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const tracks: Track[] = files.map((f, i) => ({
      id: `local-${Date.now()}-${i}`,
      videoId: '',
      title: f.name.replace(/\.[^/.]+$/, ''),
      artist: 'Local file',
      channelTitle: 'Local file',
      thumbnail: '/logo.png',
      duration: '—',
      durationSec: 0,
      // @ts-ignore
      localUrl: URL.createObjectURL(f),
    }));
    setResults(tracks);
    setHasSearched(true);
    setSubmitted('Local files');
    setError(null);
  };

  return (
    <div className="screen-inner">
      <header className="page-header">
        <div>
          <p className="eyebrow">Find music</p>
          <h1 className="page-title">Search</h1>
          <p className="page-subtitle">{isMusic ? 'Play audio files from your phone (Music mode).' : 'Search songs on YouTube and play them here.'}</p>
        </div>
      </header>

      {isMusic ? (
        <div className="empty-state glass" style={{ marginBottom: 16 }}>
          <div className="empty-icon">🎵</div>
          <h3 className="empty-title">Local music</h3>
          <p className="empty-text">Pick audio files from your phone to play in Music mode.</p>
          <label className="search-submit" style={{ display: 'inline-block', marginTop: 12, cursor: 'pointer' }}>
            Pick audio files
            <input type="file" accept="audio/*" multiple onChange={onPickLocal} style={{ display: 'none' }} />
          </label>
          <p className="empty-text" style={{ marginTop: 10, fontSize: 12 }}>Screen-off background play needs the Android app (Media3 foreground service).</p>
        </div>
      ) : (
        <form className="search-bar glass" onSubmit={onSubmit} role="search">
          <span className="search-icon"><SearchIcon size={20} /></span>
          <input className="search-input" type="search" placeholder="Search for songs, artists..." value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search music" />
          <button type="submit" className="search-submit" disabled={loading}>{loading ? '...' : 'Go'}</button>
        </form>
      )}

      {!hasSearched && !isMusic && (
        <div className="empty-state glass">
          <div className="empty-icon">🎵</div>
          <h3 className="empty-title">Search for music</h3>
          <p className="empty-text">Type a song or artist name and press Go. Results come from YouTube Music.</p>
        </div>
      )}

      {loading && <div className="empty-state glass"><div className="empty-icon">🔎</div><h3 className="empty-title">Searching...</h3><p className="empty-text">Looking for "{submitted}" on YouTube.</p></div>}
      {!loading && hasSearched && error && <div className="empty-state glass error-card"><div className="empty-icon">⚠️</div><h3 className="empty-title">Couldn't search</h3><p className="empty-text">{error}</p></div>}
      {!loading && hasSearched && !error && results.length === 0 && <div className="empty-state glass"><div className="empty-icon">🎧</div><h3 className="empty-title">No results</h3><p className="empty-text">Nothing found for "{submitted}".</p></div>}

      {!loading && !error && results.length > 0 && (
        <section className="section">
          <div className="section-header">
            <div>
              <h2 className="section-title">Results</h2>
              <p className="section-sub">{results.length} item{results.length === 1 ? '' : 's'} {submitted ? `for "${submitted}"` : ''}</p>
            </div>
          </div>
          <div className="track-list">
            {results.map((track, i) => (
              <TrackRow key={track.id} track={track} index={i + 1} onPlay={() => { playTrack(track, results); onOpenNowPlaying(); }} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
