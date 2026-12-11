import { useMemo, useState } from 'react';
import { usePlayer } from '../context/PlayerContext';
import TrackRow from '../components/TrackRow';
import { PlusIcon, MusicNoteIcon } from '../components/Icons';

export default function Library({ onOpenNowPlaying }: { onOpenNowPlaying: () => void }) {
  const { favorites, playlists, playTrack, addPlaylist, recentlyPlayed, queue } = usePlayer();
  const [view, setView] = useState<'favorites' | 'playlists'>('favorites');
  const [newName, setNewName] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [openPlaylistId, setOpenPlaylistId] = useState<string | null>(null);

  // Build a known-tracks map from what we have in memory
  const knownTracks = useMemo(() => {
    const map = new Map<string, any>();
    [...queue, ...recentlyPlayed, ...favorites].forEach((t) => map.set(t.id, t));
    return map;
  }, [queue, recentlyPlayed, favorites]);

  const openPlaylist = playlists.find((p) => p.id === openPlaylistId);
  const openPlaylistTracks = useMemo(
    () => (openPlaylist ? openPlaylist.trackIds.map((id) => knownTracks.get(id)).filter(Boolean) : []),
    [openPlaylist, knownTracks],
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addPlaylist(newName);
    setNewName('');
    setShowCreate(false);
  };

  return (
    <div className="screen-inner">
      <header className="page-header">
        <div>
          <p className="eyebrow">Your collection</p>
          <h1 className="page-title">Library</h1>
          <p className="page-subtitle">Favorites and playlists, all in one place.</p>
        </div>
      </header>

      <div className="segmented glass">
        <button
          className={`segmented-btn ${view === 'favorites' ? 'active' : ''}`}
          onClick={() => { setView('favorites'); setOpenPlaylistId(null); }}
        >
          Favorites
        </button>
        <button
          className={`segmented-btn ${view === 'playlists' ? 'active' : ''}`}
          onClick={() => setView('playlists')}
        >
          Playlists
        </button>
      </div>

      {view === 'favorites' && (
        <section className="section">
          <div className="section-header">
            <div>
              <h2 className="section-title">Liked songs</h2>
              <p className="section-sub">{favorites.length} song{favorites.length === 1 ? '' : 's'}</p>
            </div>
          </div>
          {favorites.length > 0 ? (
            <div className="track-list">
              {favorites.map((track, i) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={i + 1}
                  onPlay={() => {
                    playTrack(track, favorites);
                    onOpenNowPlaying();
                  }}
                />
              ))}
            </div>
          ) : (
            <div className="empty-state glass">
              <div className="empty-icon">💗</div>
              <h3 className="empty-title">No favorites yet</h3>
              <p className="empty-text">Tap the heart on a song and it will show up here.</p>
            </div>
          )}
        </section>
      )}

      {view === 'playlists' && (
        <section className="section">
          <div className="section-header">
            <div>
              <h2 className="section-title">Playlists</h2>
              <p className="section-sub">Made by you</p>
            </div>
            <button className="pill glass-pill-btn" onClick={() => setShowCreate((s) => !s)}>
              <PlusIcon size={16} />
              <span>New</span>
            </button>
          </div>

          {showCreate && (
            <form className="create-playlist glass" onSubmit={handleCreate}>
              <input
                className="create-playlist-input"
                placeholder="Playlist name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                autoFocus
              />
              <button type="submit" className="create-playlist-btn">Create</button>
            </form>
          )}

          {!openPlaylist && (
            <div className="playlist-list">
              {playlists.length === 0 && (
                <div className="empty-state glass">
                  <div className="empty-icon">🎶</div>
                  <h3 className="empty-title">No playlists yet</h3>
                  <p className="empty-text">Create a playlist to organize your music.</p>
                </div>
              )}
              {playlists.map((pl) => (
                <button key={pl.id} className="playlist-card glass" onClick={() => setOpenPlaylistId(pl.id)}>
                  <div className="playlist-cover">
                    {pl.cover ? (
                      <img src={pl.cover} alt="" />
                    ) : (
                      <div className="playlist-cover-fallback">
                        <MusicNoteIcon size={26} />
                      </div>
                    )}
                  </div>
                  <div className="playlist-meta">
                    <p className="playlist-name">{pl.name}</p>
                    <p className="playlist-count">{pl.trackIds.length} song{pl.trackIds.length === 1 ? '' : 's'}</p>
                  </div>
                  <span className="playlist-chevron">›</span>
                </button>
              ))}
            </div>
          )}

          {openPlaylist && (
            <div className="playlist-detail">
              <button className="back-link" onClick={() => setOpenPlaylistId(null)}>
                ‹ All playlists
              </button>
              <div className="playlist-detail-head glass">
                <div className="playlist-detail-cover">
                  {openPlaylist.cover ? <img src={openPlaylist.cover} alt="" /> : <div className="playlist-cover-fallback"><MusicNoteIcon size={30} /></div>}
                </div>
                <div>
                  <p className="eyebrow">Playlist</p>
                  <h3 className="playlist-detail-title">{openPlaylist.name}</h3>
                  <p className="playlist-count">{openPlaylistTracks.length} song{openPlaylistTracks.length === 1 ? '' : 's'}</p>
                </div>
              </div>
              {openPlaylistTracks.length > 0 ? (
                <div className="track-list">
                  {openPlaylistTracks.map((track, i) => (
                    <TrackRow
                      key={track.id}
                      track={track}
                      index={i + 1}
                      onPlay={() => {
                        playTrack(track, openPlaylistTracks);
                        onOpenNowPlaying();
                      }}
                    />
                  ))}
                </div>
              ) : (
                <div className="empty-state glass">
                  <div className="empty-icon">🎶</div>
                  <h3 className="empty-title">This playlist is empty</h3>
                  <p className="empty-text">You can add songs to playlists in Step 4 (saving & playlist management).</p>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      <p className="library-note">Saved on this phone. (Full saving is wired in Step 4.)</p>
    </div>
  );
}
