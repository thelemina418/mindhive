import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browserNotifier } from './notifier';

/** A browser's sound as Safari keeps it: stopped until `resume` is called during a click or a key. */
class Sound {
  static made: Sound[] = [];
  static pressing = false;
  state = 'suspended';
  currentTime = 0;
  destination = {};
  rung = 0;
  private waiting: (() => void)[] = [];
  constructor() {
    Sound.made.push(this);
  }
  resume() {
    if (this.state === 'running') return Promise.resolve();
    return new Promise<void>((done) => {
      this.waiting.push(done);
      if (!Sound.pressing) return;
      this.state = 'running';
      for (const go of this.waiting.splice(0)) go();
    });
  }
  createOscillator() {
    return { frequency: {}, connect: (to: unknown) => to, start: () => void this.rung++, stop: () => {} };
  }
  createGain() {
    const to = { setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} };
    return { gain: to, connect: (next: unknown) => next };
  }
}

describe('the chime, in a browser that holds sound back until it is asked for', () => {
  const page = () => {
    const target = new EventTarget();
    const press = (type = 'click') => {
      Sound.pressing = true;
      target.dispatchEvent(new Event(type));
      Sound.pressing = false;
    };
    return { target, press };
  };
  /** Both partials started, as one chime. */
  const chimes = () => Sound.made.reduce((n, s) => n + s.rung, 0) / 2;
  const settle = () => vi.advanceTimersByTimeAsync(0);

  beforeEach(() => {
    vi.useFakeTimers();
    Sound.made = [];
    vi.stubGlobal('AudioContext', Sound);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it.each(['click', 'keydown'])('sounds from a timer once a %s has started it', async (press) => {
    const p = page();
    const notifier = browserNotifier(() => false, p.target);
    p.press(press);
    await settle();
    notifier.notify('sessionEnd');
    expect(chimes()).toBe(1);
    expect(Sound.made).toHaveLength(1);
  });

  it('is started again by the next click after the browser stops it', async () => {
    const p = page();
    const notifier = browserNotifier(() => false, p.target);
    p.press();
    Sound.made[0]!.state = 'interrupted';
    p.press();
    await settle();
    notifier.notify('breatherEnd');
    expect(chimes()).toBe(1);
  });

  it('held back at an end, sounds only if let through at once, never on a click long after', async () => {
    const p = page();
    const notifier = browserNotifier(() => false, p.target);
    notifier.notify('sessionEnd');
    await vi.advanceTimersByTimeAsync(1_000);
    p.press();
    await settle();
    expect(chimes()).toBe(1);

    Sound.made[0]!.state = 'suspended';
    notifier.notify('sessionEnd');
    await vi.advanceTimersByTimeAsync(60_000);
    p.press();
    await settle();
    expect(chimes()).toBe(1);
  });

  it('is never made while muted', async () => {
    const p = page();
    const notifier = browserNotifier(() => true, p.target);
    p.press();
    notifier.notify('sessionEnd');
    await settle();
    expect(Sound.made).toHaveLength(0);
  });
});
