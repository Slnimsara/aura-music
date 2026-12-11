import { motion } from 'framer-motion';
import { usePlayer } from '../context/PlayerContext';
import { PauseIcon, PlayIcon } from './Icons';

export default function MiniPlayer({ onOpen }: { onOpen: () => void }) {
  const { currentTrack, isPlaying, togglePlay } = usePlayer();
  if (!currentTrack) return null;

  return (
    <motion.button
      className="mini-player glass-strong resume-bar"
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 16 }}
      transition={{ duration: 0.2 }}
      onClick={onOpen}
      aria-label="Resume player"
    >
      <img src={currentTrack.thumbnail} alt="" className="resume-thumb" />
      <div className="resume-meta">
        <p className="resume-title">{currentTrack.title}</p>
        <p className="resume-artist">{currentTrack.artist || 'Tap to resume'}</p>
      </div>
      <span className="resume-pill">Resume</span>
      <span
        className="mini-control-btn main resume-play"
        onClick={(e) => { e.stopPropagation(); togglePlay(); }}
        role="button"
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? <PauseIcon size={20} /> : <PlayIcon size={20} />}
      </span>
    </motion.button>
  );
}
