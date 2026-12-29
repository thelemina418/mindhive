import type { Notice, TabPage } from './tab';

/** What each notice says, as a system notification. */
const MESSAGE: Record<Notice, { title: string; body: string }> = {
  sessionEnd: { title: 'Planned time reached', body: 'Your focus session has reached its plan.' },
  breatherEnd: { title: 'Breather over', body: 'Your breather has ended.' },
};

/** How long a sound held back may still be sounded: later than this it would only puzzle. */
const LATE = 3_000;

/**
 * The browser's side of the tab's notices: a system notification (leave
 * asked on Begin focus, while the browser has not been answered) and one
 * short, soft chime unless `muted()`. The tab decides when, this only how.
 *
 * A browser holds back a page's sound until a click or key starts it, and
 * Safari until one asks by name (`resume`), so the first of either on the
 * page does, and any later one finding it stopped again: a session's end
 * comes from a timer, when it is too late to ask.
 */
export function browserNotifier(muted: () => boolean, page: EventTarget = document): Required<Pick<TabPage, 'notify' | 'askToNotify' | 'soundChime'>> {
  let audio: AudioContext | null = null;
  const wake = (): AudioContext | null => {
    if (muted() || typeof AudioContext === 'undefined') return null;
    audio ??= new AudioContext();
    // Refused outside a click or a key; the next one asks again.
    if (audio.state !== 'running') void audio.resume().catch(() => {});
    return audio;
  };
  for (const press of ['click', 'keydown']) page.addEventListener(press, wake, true);

  const ring = (on: AudioContext) => {
    const t = on.currentTime;
    // Two soft sine partials, a fifth apart, fading over a second and a half.
    for (const [freq, peak] of [
      [660, 0.12],
      [990, 0.05],
    ] as const) {
      const osc = on.createOscillator();
      const gain = on.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(peak, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
      osc.connect(gain).connect(on.destination);
      osc.start(t);
      osc.stop(t + 1.6);
    }
  };
  const soundChime = () => {
    const on = wake();
    if (!on) return;
    if (on.state === 'running') return ring(on);
    const asked = Date.now();
    void on.resume().then(
      () => {
        if (Date.now() - asked < LATE) ring(on);
      },
      () => {},
    );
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
      soundChime();
    },
    askToNotify() {
      wake();
      if (typeof Notification !== 'undefined' && Notification.permission === 'default') void Notification.requestPermission();
    },
    soundChime,
  };
}
