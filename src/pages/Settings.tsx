import { useSettings } from '../context/SettingsContext';
import type { LyricsAnim } from '../context/SettingsContext';



const ANIMS: { id: LyricsAnim; label: string }[] = [
  { id: 'apple', label: 'Apple Music-like' },
  { id: 'smooth', label: 'Smooth' },
  { id: 'simple', label: 'Simple (low power)' },
];

export default function Settings() {
  const { settings, update } = useSettings();

  const sendFeedback = () => {
    // Replace the email below with your feedback email.
    const email = ''; // TODO: set your email
    const subject = encodeURIComponent('Aura Music feedback');
    const body = encodeURIComponent('Hi Deemantha,\n\nFeedback about Aura Music:\n');
    if (email) {
      window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
    } else {
      alert('Feedback email is not set yet. Tell the developer your email and it will be added here.');
    }
  };

  return (
    <div className="screen-inner">
      <header className="page-header">
        <div>
          <p className="eyebrow">Personalize</p>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Make Aura Music feel like yours.</p>
        </div>
      </header>



      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Lyrics</h2>
            <p className="section-sub">How lyrics look and move</p>
          </div>
        </div>
        <div className="settings-list glass">
          <label className="setting-row">
            <span className="setting-label">Animation style</span>
            <select
              className="setting-select"
              value={settings.lyricsAnim}
              onChange={(e) => update('lyricsAnim', e.target.value as LyricsAnim)}
            >
              {ANIMS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </label>
          <label className="setting-row">
            <span className="setting-label">Text size</span>
            <select
              className="setting-select"
              value={settings.lyricsSize}
              onChange={(e) => update('lyricsSize', e.target.value as any)}
            >
              <option value="small">Small</option>
              <option value="medium">Medium</option>
              <option value="large">Large</option>
            </select>
          </label>
          <label className="setting-row">
            <span className="setting-label">YouTube captions only</span>
            <button
              className={`toggle ${settings.captionsOnly ? 'on' : ''}`}
              onClick={() => update('captionsOnly', !settings.captionsOnly)}
              aria-pressed={settings.captionsOnly}
              type="button"
            >
              <span className="toggle-knob" />
            </button>
          </label>
          <p className="setting-hint">Captions-only mode makes no LRCLIB requests.</p>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Comfort</h2>
            <p className="section-sub">Feel and motion</p>
          </div>
        </div>
        <div className="settings-list glass">
          <label className="setting-row">
            <span className="setting-label">Show video</span>
            <button
              className={`toggle ${settings.showVideo ? 'on' : ''}`}
              onClick={() => update('showVideo', !settings.showVideo)}
              aria-pressed={settings.showVideo}
              type="button"
            >
              <span className="toggle-knob" />
            </button>
          </label>
          <label className="setting-row">
            <span className="setting-label">Haptic feedback</span>
            <button
              className={`toggle ${settings.haptics ? 'on' : ''}`}
              onClick={() => update('haptics', !settings.haptics)}
              aria-pressed={settings.haptics}
              type="button"
            >
              <span className="toggle-knob" />
            </button>
          </label>
          <label className="setting-row">
            <span className="setting-label">Reduce motion</span>
            <button
              className={`toggle ${settings.reduceMotion ? 'on' : ''}`}
              onClick={() => update('reduceMotion', !settings.reduceMotion)}
              aria-pressed={settings.reduceMotion}
              type="button"
            >
              <span className="toggle-knob" />
            </button>
          </label>
        </div>
      </section>

      <section className="section">
        <div className="section-header">
          <div>
            <h2 className="section-title">Feedback</h2>
            <p className="section-sub">Help make Aura better</p>
          </div>
        </div>
        <button className="feedback-btn glass-pill-btn" onClick={sendFeedback}>
          Send feedback
        </button>
        <p className="setting-hint" style={{ marginTop: 10 }}>I need your email address to connect this button.</p>
      </section>

      <section className="section about-card glass">
        <img src="/logo.png" alt="Aura Music logo" className="about-logo" />
        <h2 className="about-title">Aura Music</h2>
        <p className="about-made">Made by Deemantha Senanayake</p>
        <p className="about-team">Team: Aura Frame Studio</p>
      </section>
    </div>
  );
}
