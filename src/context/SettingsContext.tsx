import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type ThemeName = 'midnight';
export type LyricsAnim = 'apple' | 'smooth' | 'simple';

export type Settings = {
  theme: ThemeName;
  lyricsAnim: LyricsAnim;
  lyricsSize: 'small' | 'medium' | 'large';
  captionsOnly: boolean;
  haptics: boolean;
  reduceMotion: boolean;
  showVideo: boolean;
};

const DEFAULTS: Settings = {
  theme: 'midnight',
  lyricsAnim: 'apple',
  lyricsSize: 'medium',
  captionsOnly: false,
  haptics: true,
  reduceMotion: false,
  showVideo: true,
};

const KEY = 'aura_settings_v1';

function load(): Settings {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
}

type Ctx = {
  settings: Settings;
  update: <K extends keyof Settings>(k: K, v: Settings[K]) => void;
};

const SettingsContext = createContext<Ctx | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch {}
  }, [settings]);

  useEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.reduceMotion = settings.reduceMotion ? '1' : '0';
  }, [settings.theme, settings.reduceMotion]);

  const value = useMemo(() => ({
    settings,
    update: <K extends keyof Settings>(k: K, v: Settings[K]) => setSettings((s) => ({ ...s, [k]: v })),
  }), [settings]);

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used within SettingsProvider');
  return ctx;
}
