import { describe, expect, it } from 'vitest';
import { createHost, localDayKey } from './host';
import { advanceTo, apply, initialState, TUNING } from '../engine/engine';

/** A Writing · ☽ habit, h1. */
const writing = () => apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });

describe('host', () => {
  it('plays nothing while the page is open in tending: the hive is frozen', () => {
    const host = createHost(writing(), 0);
    const before = host.state.value;
    host.frame(3_600_000);
    expect(host.state.value.credited).toBe(0);
    // A new game starts with TUNING.honey.start (160) honey, and an hour open in tending adds none.
    expect(host.state.value.honey.toNumber()).toBe(TUNING.played.propylaia!.start!.honey);
    expect(host.state.value.hive).toEqual(before.hive);
    expect(host.state.value.map).toEqual(before.map);
  });

  it('plays nothing for an hour of a paused session left open', () => {
    const host = createHost(writing(), 0);
    host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
    host.dispatch({ type: 'pause', at: 60_000 });
    const paused = host.state.value;
    host.frame(30 * 60_000);
    host.frame(3_660_000);
    expect(host.state.value.honey.eq(paused.honey)).toBe(true);
    expect(host.state.value.hive).toEqual(paused.hive);
    expect(host.state.value.credited).toBe(60);
  });

  it('plays a focus session once, as the engine does, not again for the page being open', () => {
    const host = createHost(writing(), 0);
    host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
    host.frame(60_000);
    const engine = advanceTo(apply(advanceTo(writing(), 0), { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 }), 60_000);
    expect(host.state.value.honey.eq(engine.honey)).toBe(true);
  });

  it('plays none of the time a saved game was closed', () => {
    const saved = advanceTo(writing(), 0);
    const host = createHost(saved, 3_600_000);
    // The starting TUNING.honey.start (160), and nothing for the hour it was closed.
    expect(host.state.value.honey.toNumber()).toBe(TUNING.played.propylaia!.start!.honey);
  });

  it('advances focus by the wall-clock gap between frames, not the frame count', () => {
    const host = createHost(writing(), 0);
    host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
    host.frame(16);
    host.frame(10_016); // a long stall: ten seconds in one frame
    expect(host.state.value.credited).toBeCloseTo(10.016);
  });

  it('credits nothing while tending', () => {
    const host = createHost(writing(), 0);
    host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 0 });
    host.frame(4_000);
    host.dispatch({ type: 'endFocus', at: 5_000 });
    host.frame(60_000);
    expect(host.state.value.credited).toBe(5);
  });

  it('holds back a hidden stretch over 30 minutes between hide and show as provisional, with no frames in between', () => {
    const host = createHost(writing(), 0);
    host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: null, at: 0 });
    host.frame(5_000);
    host.dispatch({ type: 'hide', at: 5_000 });
    host.dispatch({ type: 'show', at: 1_865_000 }); // hidden tabs get no frames
    host.frame(1_870_000);
    host.dispatch({ type: 'endFocus', at: 1_870_000 });
    expect(host.state.value.credited).toBe(10);
    expect(host.state.value.honesty?.seconds).toBe(1860);
  });

  it('credits focus only from the moment Begin focus was dispatched', () => {
    const host = createHost(writing(), 0);
    host.frame(30_000);
    host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 30_000 });
    host.frame(32_000);
    expect(host.state.value.credited).toBe(2);
  });

  it('replaces the whole state, as an import does, and keeps the clock', () => {
    const host = createHost(writing(), 0);
    host.frame(5_000);
    const imported = apply({ ...writing(), credited: 7, clock: 1 }, { type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: 25, at: 5_000 });
    host.replace(imported);
    host.frame(8_000);
    expect(host.state.value.credited).toBe(7 + 3);
  });

  describe('an import never lowers credited time', () => {
    const credited = (seconds: number) => ({ ...initialState(), credited: seconds });

    it('keeps the current credited time over a lower imported one', () => {
      const host = createHost(credited(500), 0);
      host.replace(credited(100));
      expect(host.state.value.credited).toBe(500);
    });

    it('takes a higher imported credited time', () => {
      const host = createHost(credited(100), 0);
      host.replace(credited(900));
      expect(host.state.value.credited).toBe(900);
    });
  });

  describe('a tab reopened mid-focus', () => {
    /** Plays 5 s of visible untimed focus from 0, optionally hides at 5 s, and returns what was saved. */
    const savedAt5s = (hidden: boolean) => {
      const host = createHost(writing(), 0);
      host.dispatch({ type: 'beginFocus', planet: 'Moon', habit: 'h1', minutes: null, at: 0 });
      host.frame(5_000);
      if (hidden) host.dispatch({ type: 'hide', at: 5_000 });
      return host.state.value;
    };

    it('holds over 30 minutes since a save made on hiding as provisional, for the honesty report', () => {
      const host = createHost(savedAt5s(true), 1_865_000);
      host.dispatch({ type: 'show', at: 1_865_000 });
      host.dispatch({ type: 'endFocus', at: 1_865_000 });
      expect(host.state.value.credited).toBe(5);
      expect(host.state.value.honesty?.seconds).toBe(1860);
    });

    it('trusts a shorter time since a save made on hiding', () => {
      const host = createHost(savedAt5s(true), 65_000);
      host.dispatch({ type: 'show', at: 65_000 });
      host.dispatch({ type: 'endFocus', at: 65_000 });
      expect(host.state.value.credited).toBe(65);
      expect(host.state.value.honesty).toBeNull();
    });

    it('credits the time since a save made while visible as trusted', () => {
      const host = createHost(savedAt5s(false), 1_865_000);
      host.dispatch({ type: 'endFocus', at: 1_865_000 });
      expect(host.state.value.credited).toBe(1865);
      expect(host.state.value.honesty).toBeNull();
    });
  });
});

describe('localDayKey', () => {
  it('keys a time by the browser’s local calendar day, a minute before midnight included', () => {
    expect(localDayKey(new Date(2026, 0, 5, 23, 59).getTime())).toBe('2026-01-05');
    expect(localDayKey(new Date(2026, 0, 6, 0, 0).getTime())).toBe('2026-01-06');
  });
});
