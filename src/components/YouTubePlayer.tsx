import { useEffect, useRef } from 'react';
import { usePlayer } from '../context/PlayerContext';

declare global {
  interface Window {
    YT?: any;
    onYouTubeIframeAPIReady?: () => void;
    __auraYTReadyPromise?: Promise<void>;
  }
}

function loadYouTubeAPI(): Promise<void> {
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (window.__auraYTReadyPromise) return window.__auraYTReadyPromise;
  window.__auraYTReadyPromise = new Promise<void>((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
    const existing = document.querySelector('script[data-yt-iframe="1"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.dataset.ytIframe = '1';
      document.head.appendChild(tag);
    }
  });
  return window.__auraYTReadyPromise;
}

type Props = {
  mode: 'mini' | 'nowplaying' | 'lyrics' | 'hidden';
};

export default function YouTubePlayer({ mode }: Props) {
  const {
    currentTrack,
    isPlaying,
    repeat,
    setIsPlaying,
    setCurrentTime,
    setDuration,
    playNext,
    seekRequest,
    clearSeekRequest,
    reportPlayerError,
  } = usePlayer();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<any>(null);
  const readyRef = useRef(false);
  const lastVideoIdRef = useRef<string | null>(null);
  const intervalRef = useRef<number | null>(null);
  const endedGuardRef = useRef(false);
  const isPlayingRef = useRef(isPlaying);
  const repeatRef = useRef(repeat);
  const currentTrackRef = useRef(currentTrack);

  useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
  useEffect(() => { repeatRef.current = repeat; }, [repeat]);
  useEffect(() => { currentTrackRef.current = currentTrack; }, [currentTrack]);

  // Create player once
  useEffect(() => {
    let cancelled = false;
    loadYouTubeAPI().then(() => {
      if (cancelled || !containerRef.current || playerRef.current) return;
      const initialVideoId = currentTrackRef.current?.videoId;
      const opts: any = {
        width: '100%',
        height: '100%',
        host: 'https://www.youtube.com',
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          playsinline: 1,
          fs: 0,
          iv_load_policy: 3,
          origin: window.location.origin,
          widget_referrer: window.location.href,
        },
        events: {
          onReady: () => {
            readyRef.current = true;
            try {
              const iframe = playerRef.current?.getIframe?.();
              if (iframe) {
                iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
                iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
                iframe.style.border = '0';
                iframe.style.width = '100%';
                iframe.style.height = '100%';
              }
            } catch {}
            const vid = currentTrackRef.current?.videoId;
            if (vid) {
              lastVideoIdRef.current = vid;
              if (isPlayingRef.current) {
                try { playerRef.current?.playVideo?.(); } catch {}
              } else {
                try { playerRef.current?.cueVideoById?.(vid); } catch {}
              }
            }
          },
          onStateChange: (e: any) => {
            const YT = window.YT;
            if (!YT) return;
            if (e.data === YT.PlayerState.PLAYING) {
              setIsPlaying(true);
              endedGuardRef.current = false;
              try {
                const d = playerRef.current?.getDuration?.() || 0;
                if (d > 0) setDuration(d);
              } catch {}
            } else if (e.data === YT.PlayerState.PAUSED) {
              setIsPlaying(false);
            } else if (e.data === YT.PlayerState.ENDED) {
              if (endedGuardRef.current) return;
              endedGuardRef.current = true;
              if (repeatRef.current === 'one') {
                try {
                  playerRef.current?.seekTo?.(0, true);
                  playerRef.current?.playVideo?.();
                } catch {}
                endedGuardRef.current = false;
                return;
              }
              playNext();
            }
          },
          onError: (e: any) => {
            const code = e?.data;
            let msg = 'This video could not be played. Skipping to the next one.';
            if (code === 2) msg = 'The video request was invalid. Skipping to the next one.';
            else if (code === 5) msg = 'This video could not be played in the player. Skipping to the next one.';
            else if (code === 100) msg = 'This video was not found. Skipping to the next one.';
            else if (code === 101 || code === 150) msg = 'This video cannot be played here (embedding blocked). Skipping to the next one.';
            reportPlayerError(msg);
            window.setTimeout(() => {
              playNext();
            }, 1400);
          },
        },
      };
      if (initialVideoId) opts.videoId = initialVideoId;
      try {
        playerRef.current = new window.YT.Player(containerRef.current, opts);
      } catch (e) {
        console.error('YT init failed', e);
      }
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load/switch video when track changes
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    const videoId = currentTrack?.videoId;
    if (!videoId) return;
    if (lastVideoIdRef.current === videoId) return;
    lastVideoIdRef.current = videoId;
    endedGuardRef.current = false;
    reportPlayerError(null);
    try {
      if (isPlayingRef.current) {
        player.loadVideoById({ videoId, startSeconds: 0 });
      } else {
        player.cueVideoById({ videoId, startSeconds: 0 });
      }
    } catch {}
  }, [currentTrack?.videoId, reportPlayerError]);

  // Play/pause sync
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    try {
      const state = player.getPlayerState?.();
      const YT = window.YT;
      if (!YT) return;
      if (isPlaying && state !== YT.PlayerState.PLAYING && state !== YT.PlayerState.BUFFERING) {
        player.playVideo?.();
      } else if (!isPlaying && state === YT.PlayerState.PLAYING) {
        player.pauseVideo?.();
      }
    } catch {}
  }, [isPlaying]);

  // Seek requests
  useEffect(() => {
    if (seekRequest == null) return;
    const player = playerRef.current;
    if (player && readyRef.current) {
      try {
        player.seekTo(seekRequest, true);
        setCurrentTime(seekRequest);
      } catch {}
    }
    clearSeekRequest();
  }, [seekRequest, clearSeekRequest, setCurrentTime]);

  // Poll current time
  useEffect(() => {
    if (intervalRef.current) window.clearInterval(intervalRef.current);
    intervalRef.current = window.setInterval(() => {
      const player = playerRef.current;
      if (!player || !readyRef.current) return;
      try {
        const t = player.getCurrentTime?.();
        const d = player.getDuration?.();
        if (typeof t === 'number' && isFinite(t)) setCurrentTime(t);
        if (typeof d === 'number' && isFinite(d) && d > 0) setDuration(d);
      } catch {}
    }, 500);
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
    };
  }, [setCurrentTime, setDuration]);

  // Pause when app goes to background
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) {
        try { playerRef.current?.pauseVideo?.(); } catch {}
        setIsPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [setIsPlaying]);

  return (
    <div className={`global-video-shell mode-${mode} ${currentTrack ? '' : 'is-hidden'}`} aria-label="Video player">
      <div className="global-video-frame">
        {/* YouTube replaces this div with an iframe */}
        <div ref={containerRef} className="global-video-mount" />
      </div>
      {!currentTrack && (
        <div className="global-video-empty">
          <span>Pick a song to play</span>
        </div>
      )}
    </div>
  );
}
