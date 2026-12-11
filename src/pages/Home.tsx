import { useEffect, useState } from 'react';

import { usePlayer } from '../context/PlayerContext';
import TrackRow from '../components/TrackRow';
import { PlayIcon, SearchIcon, HeartIcon } from '../components/Icons';
import { fetchTrendingMusic } from '../services/youtube';
import type { Track } from '../types';

const FILTERS = ['All', 'New Release', 'Trending', 'Top'];

export default function Home({ onOpenNowPlaying }: { onOpenNowPlaying: () => void }) {
  const { recentlyPlayed, favorites, playTrack } = usePlayer();
  const [filter, setFilter] = useState('All');
  const [trending, setTrending] = useState<Track[]>([]);
  const [loadingTrending, setLoadingTrending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoadingTrending(true);
    fetchTrendingMusic().then((items) => { if (!cancelled) setTrending(items); })
      .catch(() => {})
      .finally(() => { if (!cancelled) setLoadingTrending(false); });
    return () => { cancelled = true; };
  }, []);

  const featured = trending[0] || recentlyPlayed[0] || null;
  const topArtists = Array.from(new Map(
    [...recentlyPlayed, ...favorites, ...trending].map(t => [t.artist, { name: t.artist, image: t.thumbnail }])
  ).values()).slice(0, 6);

  const trendingList = trending.slice(0, 8);
  const madeForYou = trending.slice(2, 8);

  return (
    <div className="screen-inner">
      <header className="home-header">
        <div className="home-header-top">
          <div className="avatar-round" aria-hidden="true">A</div>
          <div className="home-header-actions">
            <button className="circle-btn" aria-label="Search" onClick={() => { /* nav handled by tab */ }}>
              <SearchIcon size={20} />
            </button>
            <button className="circle-btn" aria-label="Favorites">
              <HeartIcon size={20} />
            </button>
          </div>
        </div>
        <h1 className="home-greeting">Hi, there</h1>
      </header>

      <div className="filter-row">
        {FILTERS.map((f) => (
          <button key={f} className={`filter-pill ${filter === f ? 'active' : ''}`} onClick={() => setFilter(f)}>
            {f}
          </button>
        ))}
      </div>

      {featured && (
        <section className="section">
          <div className="featured-card">
            <div className="featured-copy">
              <p className="featured-kicker">Featured</p>
              <h2 className="featured-title">{featured.title}</h2>
              <p className="featured-sub">{featured.artist}</p>
              <button className="featured-play" onClick={() => { playTrack(featured, trending.length ? trending : [featured]); onOpenNowPlaying(); }} aria-label="Play">
                <PlayIcon size={22} />
              </button>
            </div>
            <div className="featured-art">
              <img src={featured.thumbnail} alt="" />
            </div>
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Continue listening</h2>
            <p className="section-sub">Pick up where you left off</p>
          </div>
        </div>
        {recentlyPlayed.length > 0 ? (
          <div className="track-list">
            {recentlyPlayed.slice(0, 4).map((track, i) => (
              <TrackRow key={track.id} track={track} index={i + 1} onPlay={() => { playTrack(track, recentlyPlayed); onOpenNowPlaying(); }} />
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <p className="empty-title">Nothing yet</p>
            <p className="empty-text">Play a song and it will show up here.</p>
          </div>
        )}
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Made for you</h2>
            <p className="section-sub">Based on what's trending</p>
          </div>
        </div>
        {madeForYou.length > 0 ? (
          <div className="recent-scroll">
            {madeForYou.map((track) => (
              <button key={track.id} className="recent-card" onClick={() => { playTrack(track, madeForYou); onOpenNowPlaying(); }}>
                <div className="recent-art-wrap"><img src={track.thumbnail} alt="" className="recent-art" loading="lazy" /></div>
                <p className="recent-title">{track.title}</p>
                <p className="recent-artist">{track.artist}</p>
              </button>
            ))}
          </div>
        ) : (
          <div className="empty-state"><p className="empty-text">{loadingTrending ? 'Loading suggestions...' : 'Search for music to get started.'}</p></div>
        )}
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Your top artists</h2>
            <p className="section-sub">Artists you come back to</p>
          </div>
        </div>
        {topArtists.length > 0 ? (
          <div className="artist-row">
            {topArtists.map((a) => (
              <div key={a.name} className="artist-chip">
                <img src={a.image} alt="" className="artist-avatar" />
                <p className="artist-name">{a.name}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state"><p className="empty-text">Your top artists will appear here.</p></div>
        )}
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Trending music</h2>
            <p className="section-sub">Popular right now</p>
          </div>
        </div>
        {loadingTrending && trendingList.length === 0 ? (
          <div className="empty-state"><p className="empty-text">Loading trending music...</p></div>
        ) : trendingList.length > 0 ? (
          <div className="track-list">
            {trendingList.map((track, i) => (
              <TrackRow key={track.id} track={track} index={i + 1} onPlay={() => { playTrack(track, trendingList); onOpenNowPlaying(); }} />
            ))}
          </div>
        ) : (
          <div className="empty-state"><p className="empty-text">Trending music is unavailable right now.</p></div>
        )}
      </section>
    </div>
  );
}
