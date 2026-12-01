import type { Notice, TabPage } from './tab';

/** What each notice says, as a system notification. */
const MESSAGE: Record<Notice, { title: string; body: string }> = {
  sessionEnd: { title: 'Planned time reached', body: 'Your focus session has reached its plan.' },
  breatherEnd: { title: 'Breather over', body: 'Your breather has ended.' },
};

/**
 * The browser's side of the tab's notices: a system notification (leave
 * asked on Begin focus, while the browser has not been answered) and one
 * short, soft chime unless `muted()`. Outside the tested seam: the tab
 * decides when, this only how.
 */
export function browserNotifier(muted: () => boolean): Pick<TabPage, 'notify' | 'askToNotify'> {
  let audio: AudioContext | null = null;
  const chime = () => {
    if (muted() || typeof AudioContext === 'undefined') return;
    audio ??= new AudioContext();
    const t = audio.currentTime;
    // Two soft sine partials, a fifth apart, fading over a second and a half.
    for (const [freq, peak] of [
      [660, 0.12],
      [990, 0.05],
    ] as const) {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      osc.connect(gain).connect(audio.destination);
      osc.start(t);
      osc.stop(t + 1.6);
    }
  };
  return {
    notify(kind) {
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          new Notification(MESSAGE[kind].title, { body: MESSAGE[kind].body, tag: 'mindhive' });
        } catch {
          // Some browsers allow notifications only from a service worker: the chime still sounds.
        }
      }
      chime();
    },
    askToNotify() {
      // Begin is a click, so the audio context may start here too.
      if (!muted() && typeof AudioContext !== 'undefined') audio ??= new AudioContext();
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission();
    },
  };
}
