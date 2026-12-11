export type Track = {
  id: string;
  videoId: string;
  title: string;
  artist: string;
  channelTitle: string;
  thumbnail: string;
  duration: string;
  durationSec: number;
  localUrl?: string;
};

export type Playlist = {
  id: string;
  name: string;
  trackIds: string[];
  createdAt: number;
  cover?: string;
};

export type Mood = {
  id: string;
  label: string;
  emoji: string;
  description: string;
  color: string;
};
