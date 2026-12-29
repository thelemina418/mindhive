import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { browser } from './tab.test-helper';

describe('the holding tab announces the end of a session or breather', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  const MIN = 60_000;

  /** A tab of a fresh browser in a 25-minute session begun now. */
  function focusing() {
    const b = browser();
    const tab = b.open();
    tab.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
    /** Passes `ms` in frames a minute apart, as the clock would. */
    const run = (ms: number) => {
      for (let left = ms; left > 0; left -= MIN) {
        b.pass(Math.min(MIN, left));
        tab.frame(b.now());
      }
    };
    return { b, tab, run };
  }

  it('once at the planned end, not again while the session runs on past it', () => {
    const { tab, run } = focusing();
    run(24 * MIN);
    expect(tab.page.notices).toEqual([]);
    run(MIN);
    expect(tab.page.notices).toEqual(['sessionEnd']);
    run(30 * MIN);
    expect(tab.state.value.session.mode).toBe('focus');
    expect(tab.page.notices).toEqual(['sessionEnd']);
  });

  it('at the planned end with Overrun off, as the session ends by itself', () => {
    const { tab, run, b } = focusing();
    tab.dispatch({ type: 'setOverrun', on: false, at: b.now() });
    run(26 * MIN);
    expect(tab.state.value.session.mode).toBe('tending');
    expect(tab.page.notices).toEqual(['sessionEnd']);
  });

  it('at the planned end reached while the tab is hidden', () => {
    const { tab, run } = focusing();
    tab.page.hide();
    run(26 * MIN);
    expect(tab.page.notices).toEqual(['sessionEnd']);
  });

  it('on time in a hidden tab whose frames have stopped: one timer, set for the end the engine plans', () => {
    const { b, tab, run } = focusing();
    tab.page.hide();
    // No frame at all from here: only the tab's own timer can announce.
    b.pass(25 * MIN - 1_000);
    expect(tab.page.notices).toEqual([]);
    b.pass(1_000);
    expect(tab.page.notices).toEqual(['sessionEnd']);

    tab.page.show();
    run(MIN);
    tab.dispatch({ type: 'endFocus', at: b.now() });
    tab.dispatch({ type: 'dismiss', at: b.now() });
    tab.dispatch({ type: 'takeBreather', at: b.now() });
    const length = tab.state.value.breather!.length * 1000;
    tab.page.hide();
    b.pass(length - 1_000);
    expect(tab.page.notices).toEqual(['sessionEnd']);
    b.pass(1_000);
    expect(tab.page.notices).toEqual(['sessionEnd', 'breatherEnd']);
  });

  it('never for a session ended before its plan', () => {
    const { b, tab, run } = focusing();
    run(10 * MIN);
    tab.dispatch({ type: 'endFocus', at: b.now() });
    run(30 * MIN);
    expect(tab.page.notices).toEqual([]);
  });

  it('once when a breather ends by itself, never when it is returned from early', () => {
    const { b, tab, run } = focusing();
    run(25 * MIN);
    tab.dispatch({ type: 'endFocus', at: b.now() });
    tab.dispatch({ type: 'dismiss', at: b.now() });
    tab.dispatch({ type: 'takeBreather', at: b.now() });
    run(6 * MIN);
    expect(tab.page.notices).toEqual(['sessionEnd', 'breatherEnd']);

    tab.dispatch({ type: 'dismiss', at: b.now() });
    tab.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
    run(25 * MIN);
    tab.dispatch({ type: 'endFocus', at: b.now() });
    tab.dispatch({ type: 'dismiss', at: b.now() });
    tab.dispatch({ type: 'takeBreather', at: b.now() });
    run(MIN);
    tab.dispatch({ type: 'endBreather', at: b.now() });
    expect(tab.page.notices).toEqual(['sessionEnd', 'breatherEnd', 'sessionEnd']);
  });

  it('never from a frozen tab', () => {
    const { b, tab, run } = focusing();
    b.open();
    run(30 * MIN);
    expect(tab.page.notices).toEqual([]);
  });

  it('sounds the chime as it is turned on, and not as it is turned off', () => {
    const b = browser();
    const tab = b.open();
    const heard: boolean[] = [];
    // Heard once the setting stands, so the page finds itself unmuted.
    tab.page.soundChime = () => void heard.push(tab.state.value.mute);
    tab.dispatch({ type: 'setMute', on: true, at: b.now() });
    expect(heard).toEqual([]);
    tab.dispatch({ type: 'setMute', on: false, at: b.now() });
    expect(heard).toEqual([false]);
  });

  it('asks to notify on Begin', () => {
    const b = browser();
    const tab = b.open();
    const asked: number[] = [];
    tab.page.askToNotify = () => void asked.push(1);
    tab.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: b.now() });
    expect(asked).toEqual([1]);
  });
});
