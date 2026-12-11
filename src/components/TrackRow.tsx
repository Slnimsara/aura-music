import type { Track } from '../types';
import { usePlayer } from '../context/PlayerContext';
import { HeartIcon, PlayIcon, PauseIcon } from './Icons';

export default function TrackRow({
  track,
  index,
  onPlay,
  compact = false,
}: {
  track: Track;
  index?: number;
  onPlay: () => void;
  compact?: boolean;
}) {
  const { currentTrack, isPlaying, isFavorite, toggleFavorite } = usePlayer();
  const active = currentTrack?.id === track.id;
  const fav = isFavorite(track.id);

  return (
    <div className={`track-row ${active ? 'active' : ''} ${compact ? 'compact' : ''}`}>
      <button className="track-row-main" onClick={onPlay}>
        <div className="track-thumb-wrap">
          {index !== undefined && <span className="track-index">{index}</span>}
          <img src={track.thumbnail} alt="" className="track-thumb" loading="lazy" />
          <div className="track-thumb-overlay">
            {active && isPlaying ? <PauseIcon size={18} /> : <PlayIcon size={18} />}
          </div>
        </div>
        <div className="track-meta">
          <p className="track-title">{track.title}</p>
          <p className="track-artist">{track.artist}</p>
        </div>
        <span className="track-duration">{track.duration}</span>
      </button>
      <button
        className={`icon-btn plain track-fav glass-btn ${fav ? 'active' : ''}`}
        aria-label={fav ? 'Remove from favorites' : 'Add to favorites'}
        onClick={(e) => {
          e.stopPropagation();
          toggleFavorite(track);
        }}
      >
        <HeartIcon size={18} filled={fav} />
      </button>
    </div>
  );
}
