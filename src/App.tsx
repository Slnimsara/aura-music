import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import './App.css';
import { PlayerProvider, usePlayer } from './context/PlayerContext';
import { SettingsProvider } from './context/SettingsContext';
import Home from './pages/Home';
import Search from './pages/Search';
import Library from './pages/Library';
import NowPlaying from './pages/NowPlaying';
import Settings from './pages/Settings';
import MiniPlayer from './components/MiniPlayer';
import BottomNav from './components/BottomNav';

export type Tab = 'home' | 'search' | 'library' | 'settings';
export type AppMode = 'video' | 'music';

function Splash({ onDone }: { onDone: () => void }) {
  useEffect(() => {
    const t = window.setTimeout(onDone, 2000);
    return () => window.clearTimeout(t);
  }, [onDone]);
  return (
    <motion.div className="splash" initial={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
      <motion.div className="splash-inner" initial={{ opacity: 0, scale: 0.86 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, ease: 'easeOut' }}>
        <img src="/logo.png" alt="Aura Music" className="splash-logo" />
        <p className="splash-sub">Developing App</p>
        <p className="splash-brand">Aura Frame Studio</p>
      </motion.div>
    </motion.div>
  );
}

function ModeSwitch({ mode, onChange }: { mode: AppMode; onChange: (m: AppMode) => void }) {
  return (
    <div className="mode-switch" aria-label="Mode switch">
      <button className={`mode-btn ${mode === 'video' ? 'active' : ''}`} onClick={() => onChange('video')} aria-pressed={mode==='video'}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="5" width="14" height="14" rx="3"/><path d="m17 9 4-2v10l-4-2z"/></svg>
        <span>Video</span>
      </button>
      <button className={`mode-btn ${mode === 'music' ? 'active' : ''}`} onClick={() => onChange('music')} aria-pressed={mode==='music'}>
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M9 18V5l10-2v13"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="16" r="2"/></svg>
        <span>Music</span>
      </button>
    </div>
  );
}

function AppShell() {
  const [tab, setTab] = useState<Tab>('home');
  const [showNowPlaying, setShowNowPlaying] = useState(false);
  const [mode, setMode] = useState<AppMode>('video');
  const [showSplash, setShowSplash] = useState(() => !localStorage.getItem('aura_seen_splash'));
  const { currentTrack, playerError, setIsPlaying } = usePlayer();

  const finishSplash = () => {
    try { localStorage.setItem('aura_seen_splash', '1'); } catch {}
    setShowSplash(false);
    setTab('home');
  };

  const openNowPlaying = () => {
    if (!currentTrack) return;
    setShowNowPlaying(true);
  };
  const closeNowPlaying = () => { setIsPlaying(false); setShowNowPlaying(false); };

  return (
    <div className="app-root">
      <div className="phone-frame">
        <div className="ambient ambient-a" />
        <div className="ambient ambient-b" />
        <div className="ambient ambient-c" />

        <div className="app-content">
          <div className="top-safe">
            <ModeSwitch mode={mode} onChange={setMode} />
          </div>
          <main className="screen-area">
            <AnimatePresence mode="wait">
              {tab === 'home' && (
                <motion.div key="home" className="screen" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <Home onOpenNowPlaying={openNowPlaying} />
                </motion.div>
              )}
              {tab === 'search' && (
                <motion.div key="search" className="screen" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <Search onOpenNowPlaying={openNowPlaying} mode={mode} />
                </motion.div>
              )}
              {tab === 'library' && (
                <motion.div key="library" className="screen" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <Library onOpenNowPlaying={openNowPlaying} />
                </motion.div>
              )}
              {tab === 'settings' && (
                <motion.div key="settings" className="screen" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.25 }}>
                  <Settings />
                </motion.div>
              )}
            </AnimatePresence>
          </main>

          <div className="bottom-stack">
            {playerError && !showNowPlaying && (
              <div className="player-error-toast glass">{playerError}</div>
            )}
            {currentTrack && !showNowPlaying && (
              <MiniPlayer onOpen={openNowPlaying} />
            )}
            <BottomNav active={tab} onChange={setTab} />
          </div>
        </div>

        {currentTrack && (
          <NowPlaying
            open={showNowPlaying}
            onClose={closeNowPlaying}
          />
        )}

        <AnimatePresence>
          {showSplash && <Splash onDone={finishSplash} />}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <PlayerProvider>
        <AppShell />
      </PlayerProvider>
    </SettingsProvider>
  );
}
