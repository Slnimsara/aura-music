import type { Mood, Playlist, Track } from '../types';

export const dummyTracks: Track[] = [
  {
    id: '1',
    videoId: 'jfKfPfyJRdk',
    title: 'lofi hip hop radio - beats to relax/study to',
    artist: 'Lofi Girl',
    channelTitle: 'Lofi Girl',
    thumbnail: 'https://img.youtube.com/vi/jfKfPfyJRdk/mqdefault.jpg',
    duration: 'LIVE',
    durationSec: 0,
  },
  {
    id: '2',
    videoId: 'n61ULEU7CO0',
    title: 'Best Indie Folk Songs of All Time',
    artist: 'Indie Folk Central',
    channelTitle: 'Indie Folk Central',
    thumbnail: 'https://i.ytimg.com/vi/n61ULEU7CO0/hqdefault.jpg',
    duration: '1:24:10',
    durationSec: 5050,
  },
  {
    id: '3',
    videoId: 'DWcJFNfaw9c',
    title: 'Midnight City',
    artist: 'M83',
    channelTitle: 'M83',
    thumbnail: 'https://i.ytimg.com/vi/DWcJFNfaw9c/hqdefault.jpg',
    duration: '4:04',
    durationSec: 244,
  },
  {
    id: '4',
    videoId: '5qap5aO4i9A',
    title: 'Chillhop Radio - jazzy & lofi hip hop beats',
    artist: 'Chillhop Music',
    channelTitle: 'Chillhop Music',
    thumbnail: 'https://i.ytimg.com/vi/5qap5aO4i9A/hqdefault.jpg',
    duration: 'LIVE',
    durationSec: 0,
  },
  {
    id: '5',
    videoId: 'kJQP7kiw5Fk',
    title: 'Despacito',
    artist: 'Luis Fonsi ft. Daddy Yankee',
    channelTitle: 'Luis Fonsi',
    thumbnail: 'https://i.ytimg.com/vi/kJQP7kiw5Fk/hqdefault.jpg',
    duration: '4:42',
    durationSec: 282,
  },
  {
    id: '6',
    videoId: 'JGwWNGJdvx8',
    title: 'Shape of You',
    artist: 'Ed Sheeran',
    channelTitle: 'Ed Sheeran',
    thumbnail: 'https://i.ytimg.com/vi/JGwWNGJdvx8/hqdefault.jpg',
    duration: '4:24',
    durationSec: 264,
  },
  {
    id: '7',
    videoId: 'RgKAFK5djSk',
    title: 'See You Again',
    artist: 'Wiz Khalifa ft. Charlie Puth',
    channelTitle: 'Wiz Khalifa',
    thumbnail: 'https://i.ytimg.com/vi/RgKAFK5djSk/hqdefault.jpg',
    duration: '3:58',
    durationSec: 238,
  },
  {
    id: '8',
    videoId: 'fRh_vgS2dFE',
    title: 'Sorry',
    artist: 'Justin Bieber',
    channelTitle: 'Justin Bieber',
    thumbnail: 'https://i.ytimg.com/vi/fRh_vgS2dFE/hqdefault.jpg',
    duration: '3:25',
    durationSec: 205,
  },
];

export const recentlyPlayed: Track[] = [dummyTracks[2], dummyTracks[5], dummyTracks[0], dummyTracks[6]];

export const moodShortcuts: Mood[] = [
  { id: 'chill', label: 'Chill', emoji: '🌙', description: 'Soft & easy', color: '#E8D7F7' },
  { id: 'focus', label: 'Focus', emoji: '☁️', description: 'Deep flow', color: '#DCEEF8' },
  { id: 'energy', label: 'Energy', emoji: '✨', description: 'Lift me up', color: '#FDE3D2' },
  { id: 'romance', label: 'Romance', emoji: '🌸', description: 'Sweet mood', color: '#F9D8E3' },
];

export const dummyPlaylists: Playlist[] = [
  { id: 'p1', name: 'Late Night', trackIds: ['1', '3', '4'], createdAt: Date.now() - 86400000 * 3, cover: dummyTracks[0].thumbnail },
  { id: 'p2', name: 'Easy Morning', trackIds: ['2', '6', '8'], createdAt: Date.now() - 86400000, cover: dummyTracks[5].thumbnail },
];

export type LyricLine = {
  time: number; // seconds
  text: string;
};

export const dummyLyrics: LyricLine[] = [
  { time: 0, text: '♪' },
  { time: 6, text: 'We were running through the midnight' },
  { time: 11, text: 'Chasing colors in the sky' },
  { time: 16, text: 'Every moment felt like golden light' },
  { time: 21, text: 'Like a dream we didn\'t want to leave behind' },
  { time: 27, text: 'And the world was soft around us' },
  { time: 32, text: 'Every sound a lullaby' },
  { time: 37, text: 'Holding on to something weightless' },
  { time: 42, text: 'You and I, you and I' },
  { time: 48, text: 'Let the music pull us closer' },
  { time: 53, text: 'Let the night slow down' },
  { time: 58, text: 'In this quiet little moment' },
  { time: 63, text: 'Nothing else is loud' },
  { time: 69, text: 'We were running through the midnight' },
  { time: 74, text: 'Chasing colors in the sky' },
  { time: 79, text: 'Every moment felt like golden light' },
  { time: 84, text: 'Like a dream we didn\'t want to leave behind' },
  { time: 92, text: '♪' },
];
