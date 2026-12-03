import { describe, expect, it } from 'vitest';
import { createHost, freshSeed, localDayKey } from './host';
import { apply, initialState } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { aside } from '../engine/target.test-helper';

/** A Writing · ☉ habit, h1. */
/** The opening hive with Sol on A, next to the Heart: 2 qi/s drained 20%, 1.6 honey/s. */
const writing = () => apply(initialState(), { type: 'createHabit', name: 'Writing', planet: 'Moon', at: 0 });
/** Writing, and Sol on A beside the Heart (1.6 honey/s), its target taking nothing. */
const hived = () => aside(apply(writing(), { type: 'place', variety: 'Sol', cell: { q: 1, r: 0 }, at: 0 }));

describe('host', () => {
  it('advances focus by the wall-clock gap between frames, not the frame count', () => {
    const host = createHost(hived(), 0);
    host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    host.frame(16);
    host.frame(10_016); // a long stall: ten seconds in one frame
    expect(fmt(host.state.value.honey)).toBe('16');
  });

  it('keeps honey frozen while tending', () => {
    const host = createHost(hived(), 0);
    host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 });
    host.frame(4_000);
    host.dispatch({ type: 'endFocus', at: 5_000 });
    host.frame(60_000);
    expect(fmt(host.state.value.honey)).toBe('8');
  });

  it('holds back a hidden stretch over 30 minutes between hide and show as provisional, with no frames in between', () => {
    const host = createHost(hived(), 0);
    host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
    host.frame(5_000);
    host.dispatch({ type: 'hide', at: 5_000 });
    host.dispatch({ type: 'show', at: 1_865_000 }); // hidden tabs get no frames
    host.frame(1_870_000);
    host.dispatch({ type: 'endFocus', at: 1_870_000 });
    expect(host.state.value.credited).toBe(10);
    expect(host.state.value.honesty?.awaySeconds).toBe(1860);
  });

  it('credits focus only from the moment Begin focus was dispatched', () => {
    const host = createHost(hived(), 0);
    host.frame(30_000);
    host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: 25, at: 30_000 });
    host.frame(32_000);
    expect(host.state.value.honey.toNumber()).toBeCloseTo(3.2);
  });

  it('replaces the whole state, as an import does, and keeps the clock', () => {
    const host = createHost(hived(), 0);
    host.frame(5_000);
    const imported = apply({ ...hived(), honey: D(7), clock: 1 }, { type: 'beginFocus', habit: 'h1', minutes: 25, at: 5_000 });
    host.replace(imported);
    host.frame(8_000);
    expect(host.state.value.honey.toNumber()).toBeCloseTo(7 + 4.8);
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
      host.dispatch({ type: 'beginFocus', habit: 'h1', minutes: null, at: 0 });
      host.frame(5_000);
      if (hidden) host.dispatch({ type: 'hide', at: 5_000 });
      return host.state.value;
    };

    it('holds over 30 minutes since a save made on hiding as provisional, for the honesty report', () => {
      const host = createHost(savedAt5s(true), 1_865_000);
      host.dispatch({ type: 'show', at: 1_865_000 });
      host.dispatch({ type: 'endFocus', at: 1_865_000 });
      expect(host.state.value.credited).toBe(5);
      expect(host.state.value.honesty?.awaySeconds).toBe(1860);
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

describe('freshSeed', () => {
  it('picks a whole-number seed for a new game from the random source', () => {
    expect(freshSeed(() => 0)).toBe(0);
    expect(freshSeed(() => 0.5)).toBe(2 ** 31);
    const seed = freshSeed();
    expect(Number.isInteger(seed)).toBe(true);
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThan(2 ** 32);
  });
});
