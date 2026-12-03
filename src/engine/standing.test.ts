/** A planet's standing (#154): everything the UI shows about one planet, in one value. */
import { describe, expect, it } from 'vitest';
import { advanceTo, apply, initialState, planetStanding, TUNING, type GameState } from './engine';
import { citrinitasState } from './abyss.test-helper';
import type { ShellPlanet } from './shells';

const HOUR = 3600;

/** `s` with ♂ and ♃ unsealed and Running attuned to ♂ (h1). */
const running = (): GameState =>
  apply(advanceTo({ ...initialState(), unsealed: ['Mars', 'Jupiter'] }, 0), { type: 'createHabit', name: 'Running', planet: 'Mars', at: 0 });

/** `s` with `planet`'s averse shell conquered, by editing only the hive's cells. */
const fallen = (s: GameState, planet: ShellPlanet): GameState => ({
  ...s,
  hive: { ...s.hive, cells: { ...s.hive.cells, [s.hive.shells[planet]!]: { kind: 'open' } } },
});

describe('planetStanding', () => {
  it('a sealed planet reads sealed, at level 0 with nothing to place', () => {
    const s = planetStanding(initialState(), 'Saturn');
    expect(s.sealed).toBe(true);
    expect(s.progress).toMatchObject({ level: 0, hours: 0, next: 0.5, share: 0 });
    expect(s.allowance).toBe(0);
    expect(s.remaining).toBe(0);
  });

  it('an unsealed planet partway to its next level: its level, hours, next threshold and share, and its allowance', () => {
    // ☽'s levels come at 0.5, 1.5 and 3 h: 2 h is level 2, a third of the way to level 3.
    const s = planetStanding({ ...initialState(), planetTime: { Moon: 2 * HOUR } }, 'Moon');
    expect(s.sealed).toBe(false);
    expect(s.progress).toMatchObject({ level: 2, hours: 2, next: 3 });
    expect(s.progress.share).toBeCloseTo(1 / 3, 9);
    // The opening ☽ 1, plus one per level.
    expect(s.allowance).toBe(3);
    expect(s.remaining).toBe(3);
  });

  it('a rectified planet says so, with its factor; an unrectified one is ×1', () => {
    const s = citrinitasState();
    expect(planetStanding(s, 'Mars')).toMatchObject({ rectified: false, rectification: 1 });
    expect(planetStanding(fallen(s, 'Mars'), 'Mars')).toMatchObject({ rectified: true, rectification: TUNING.rectified.planet });
  });

  describe('Dignity', () => {
    const dignity = (hours: number) => planetStanding({ ...initialState(), dignity: { Moon: hours * HOUR } }, 'Moon').dignity;

    it('at none: no hours, ×1, no pips, and the first pip fills past 0 h', () => {
      expect(dignity(0)).toEqual({ hours: 0, factor: 1, pips: 0, nextPipAt: 0 });
    });

    it('carries the raw hours and the factor they give', () => {
      expect(dignity(2.45).hours).toBe(2.45);
      expect(dignity(3).factor).toBeCloseTo(1 + TUNING.dignity.k * 2, 9);
    });

    it('fills a pip past each of 1, 3, 7 and 15 h, and names the next until all five are filled', () => {
      const pips = (h: number) => [dignity(h).pips, dignity(h).nextPipAt];
      expect(pips(0.5)).toEqual([1, 1]);
      expect(pips(1)).toEqual([1, 1]);
      expect(pips(1.01)).toEqual([2, 3]);
      expect(pips(3)).toEqual([2, 3]);
      expect(pips(3.01)).toEqual([3, 7]);
      expect(pips(7)).toEqual([3, 7]);
      expect(pips(7.01)).toEqual([4, 15]);
      expect(pips(15)).toEqual([4, 15]);
      expect(pips(15.01)).toEqual([5, null]);
      expect(pips(1000)).toEqual([5, null]);
    });
  });

  it('☉ holds a habit and has Dignity like any planet (ADR 0013)', () => {
    const s = apply(advanceTo({ ...initialState(), dignity: { Sun: 2 * HOUR } }, 0), { type: 'createHabit', name: 'Meditation', planet: 'Sun', at: 0 });
    const sun = planetStanding(s, 'Sun');
    expect(sun.practice?.name).toBe('Meditation');
    expect(sun.dignity).toMatchObject({ hours: 2, pips: 2, nextPipAt: 3 });
  });

  it('the Hour: the plan’s Hour while tending, the session’s in focus, never ☉ (ADR 0012)', () => {
    const planned = apply(running(), { type: 'setPlan', habit: 'h1', hour: 'Jupiter', at: 0 });
    expect(planetStanding(planned, 'Jupiter').isHour).toBe(true);
    expect(planetStanding(planned, 'Mars').isHour).toBe(false);
    expect(planetStanding(planned, 'Sun').isHour).toBe(false);
    const focus = apply(planned, { type: 'beginFocus', habit: 'h1', minutes: 25, hour: 'Mars', at: 0 });
    expect(planetStanding(focus, 'Mars').isHour).toBe(true);
    expect(planetStanding(focus, 'Jupiter').isHour).toBe(false);
  });

  it('the habit a planet holds, and whether it is the current practice: the session’s in focus, else the plan’s', () => {
    const s = apply(running(), { type: 'createHabit', name: 'Chess', planet: 'Jupiter', at: 0 });
    expect(planetStanding(s, 'Mars')).toMatchObject({ practice: { name: 'Running' }, isPractice: false });
    expect(planetStanding(s, 'Moon')).toMatchObject({ practice: null, isPractice: false });
    const planned = apply(s, { type: 'setPlan', habit: 'h1', at: 0 });
    expect(planetStanding(planned, 'Mars').isPractice).toBe(true);
    expect(planetStanding(planned, 'Jupiter')).toMatchObject({ practice: { name: 'Chess' }, isPractice: false });
    const focus = apply(planned, { type: 'beginFocus', habit: 'h2', minutes: 25, at: 0 });
    expect(planetStanding(focus, 'Jupiter').isPractice).toBe(true);
    expect(planetStanding(focus, 'Mars').isPractice).toBe(false);
  });

  it('a habit archived mid-session is still its planet’s practice until the session ends', () => {
    const focus = apply(apply(running(), { type: 'beginFocus', habit: 'h1', minutes: 25, at: 0 }), { type: 'archiveHabit', habit: 'h1', at: 0 });
    expect(focus.habits[0]!.archived).toBe(true);
    expect(planetStanding(focus, 'Mars')).toMatchObject({ practice: { name: 'Running' }, isPractice: true });
  });

  it('an archived habit is held by no planet', () => {
    const s: GameState = { ...initialState(), habits: [{ id: 'h1', name: 'Reading', planet: 'Moon', archived: true }] };
    expect(planetStanding(s, 'Moon').practice).toBeNull();
  });
});
