import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { Playlist, Track } from '../types';

type RepeatMode = 'off' | 'all' | 'one';

type PlayerContextValue = {
  queue: Track[];
  currentTrack: Track | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  favorites: Track[];
  playlists: Playlist[];
  recentlyPlayed: Track[];
  seekRequest: number | null;
  playerError: string | null;
  playTrack: (track: Track, queue?: Track[]) => void;
  togglePlay: () => void;
  playNext: () => void;
  playPrev: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleFavorite: (track: Track) => void;
  seekTo: (time: number) => void;
  requestSeek: (time: number) => void;
  clearSeekRequest: () => void;
  setCurrentTime: (time: number) => void;
  setDuration: (time: number) => void;
  setIsPlaying: (v: boolean) => void;
  addPlaylist: (name: string) => void;
  toggleTrackInPlaylist: (playlistId: string, trackId: string) => void;
  isFavorite: (trackId: string) => boolean;
  reportPlayerError: (msg: string | null) => void;
};

const PlayerContext = createContext<PlayerContextValue | null>(null);

export function PlayerProvider({ children }: { children: React.ReactNode }) {
  const [queue, setQueue] = useState<Track[]>([]);
  const [currentTrack, setCurrentTrack] = useState<Track | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState<RepeatMode>('off');
  const [favorites, setFavorites] = useState<Track[]>([]);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [recentlyPlayed, setRecentlyPlayed] = useState<Track[]>([]);
  const [seekRequest, setSeekRequest] = useState<number | null>(null);
  const [playerError, setPlayerError] = useState<string | null>(null);

  const playTrack = useCallback((track: Track, newQueue?: Track[]) => {
    if (newQueue) setQueue(newQueue);
    setCurrentTrack(track);
    setCurrentTime(0);
    setDuration(track.durationSec || 0);
    setIsPlaying(true);
    setPlayerError(null);
    setRecentlyPlayed((prev) => {
      const next = [track, ...prev.filter((t) => t.id !== track.id)];
      return next.slice(0, 12);
    });
  }, []);

  const togglePlay = useCallback(() => {
    setIsPlaying((p) => !p);
  }, []);

  const playNext = useCallback(() => {
    setQueue((q) => {
      setCurrentTrack((curr) => {
        if (!curr || q.length === 0) return curr;
        const idx = q.findIndex((t) => t.id === curr.id);
        let next: Track | undefined;
        if (shuffle) {
          const others = q.filter((t) => t.id !== curr.id);
          next = others[Math.floor(Math.random() * others.length)] || q[0];
        } else {
          const nextIndex = idx + 1;
          if (nextIndex >= q.length) {
            if (repeat === 'all') next = q[0];
            else {
              setIsPlaying(false);
              return curr;
            }
          } else {
            next = q[nextIndex];
          }
        }
        if (next) {
          setCurrentTime(0);
          setDuration(next.durationSec || 0);
          setIsPlaying(true);
          setPlayerError(null);
          setRecentlyPlayed((prev) => [next!, ...prev.filter((t) => t.id !== next!.id)].slice(0, 12));
          return next;
        }
        return curr;
      });
      return q;
    });
  }, [shuffle, repeat]);

  const playPrevSafe = useCallback(() => {
    if (currentTime > 3) {
      setSeekRequest(0);
      setCurrentTime(0);
      return;
    }
    if (!currentTrack || queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrack.id);
    const prevIndex = idx - 1;
    if (prevIndex < 0) {
      if (repeat === 'all') {
        const prev = queue[queue.length - 1];
        playTrack(prev, queue);
      } else {
        setSeekRequest(0);
        setCurrentTime(0);
      }
      return;
    }
    const prev = queue[prevIndex];
    playTrack(prev, queue);
  }, [currentTime, currentTrack, queue, repeat, playTrack]);

  const toggleShuffle = useCallback(() => setShuffle((s) => !s), []);
  const cycleRepeat = useCallback(() => {
    setRepeat((r) => (r === 'off' ? 'all' : r === 'all' ? 'one' : 'off'));
  }, []);

  const toggleFavorite = useCallback((track: Track) => {
    setFavorites((prev) => {
      const exists = prev.some((t) => t.id === track.id);
      if (exists) return prev.filter((t) => t.id !== track.id);
      return [track, ...prev];
    });
  }, []);

  const isFavorite = useCallback((trackId: string) => favorites.some((t) => t.id === trackId), [favorites]);

  const seekTo = useCallback((time: number) => {
    const clamped = Math.max(0, time);
    setCurrentTime(clamped);
  }, []);

  const requestSeek = useCallback((time: number) => {
    const clamped = Math.max(0, time);
    setSeekRequest(clamped);
    setCurrentTime(clamped);
  }, []);

  const clearSeekRequest = useCallback(() => setSeekRequest(null), []);

  const reportPlayerError = useCallback((msg: string | null) => {
    setPlayerError(msg);
  }, []);

  const addPlaylist = useCallback((name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setPlaylists((prev) => [
      { id: `p-${Date.now()}`, name: trimmed, trackIds: [], createdAt: Date.now() },
      ...prev,
    ]);
  }, []);

  const toggleTrackInPlaylist = useCallback((playlistId: string, trackId: string) => {
    setPlaylists((prev) =>
      prev.map((p) => {
        if (p.id !== playlistId) return p;
        const has = p.trackIds.includes(trackId);
        return { ...p, trackIds: has ? p.trackIds.filter((id) => id !== trackId) : [...p.trackIds, trackId] };
      }),
    );
  }, []);

  // When repeat-one and ended, handle via player; also expose through next
  useEffect(() => {
    // no-op placeholder; repeat-one handled in player onEnd by seeking to 0
  }, [repeat]);

  const value = useMemo(
    () => ({
      queue,
      currentTrack,
      isPlaying,
      currentTime,
      duration,
      shuffle,
      repeat,
      favorites,
      playlists,
      recentlyPlayed,
      seekRequest,
      playerError,
      playTrack,
      togglePlay,
      playNext,
      playPrev: playPrevSafe,
      toggleShuffle,
      cycleRepeat,
      toggleFavorite,
      seekTo,
      requestSeek,
      clearSeekRequest,
      setCurrentTime,
      setDuration,
      setIsPlaying,
      addPlaylist,
      toggleTrackInPlaylist,
      isFavorite,
      reportPlayerError,
    }),
    [queue, currentTrack, isPlaying, currentTime, duration, shuffle, repeat, favorites, playlists, recentlyPlayed, seekRequest, playerError, playTrack, togglePlay, playNext, playPrevSafe, toggleShuffle, cycleRepeat, toggleFavorite, seekTo, requestSeek, clearSeekRequest, addPlaylist, toggleTrackInPlaylist, isFavorite, reportPlayerError],
  );

  return <PlayerContext.Provider value={value}>{children}</PlayerContext.Provider>;
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error('usePlayer must be used within PlayerProvider');
  return ctx;
}
