import React from 'react';
import { LyricPlayer } from '@applemusic-like-lyrics/react';
import '@applemusic-like-lyrics/core/style.css';

type Props = {
  lyricLines: any[];
  currentTime: number;
  playing: boolean;
  isSeeking: boolean;
  onLineClick?: (line: any) => void;
  onFail?: () => void;
};

type State = { failed: boolean };

export default class SafeLyricPlayer extends React.Component<Props, State> {
  state: State = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { this.props.onFail?.(); }
  render() {
    if (this.state.failed) return null;
    return (
      <LyricPlayer
        lyricLines={this.props.lyricLines as any}
        currentTime={this.props.currentTime}
        playing={this.props.playing}
        isSeeking={this.props.isSeeking}
        alignAnchor="center"
        alignPosition={0.4}
        onLyricLineClick={this.props.onLineClick as any}
      />
    );
  }
}
