import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, initialState, levelProgress, placedCount, planetLevel, remaining, type GameState } from './engine';
import { edited, habit, scenario, unsealed, withPlanetTime } from './scenario.test-helper';
import { hiddenFocus, startFocus } from './focus.test-helper';

const H = 3600;

describe('planetLevel', () => {
  it('is 0 below half an hour and 1 at half an hour', () => {
    expect(planetLevel(0, 'Moon')).toBe(0);
    expect(planetLevel(0.5 * H - 1, 'Moon')).toBe(0);
    expect(planetLevel(0.5 * H, 'Moon')).toBe(1);
  });

  it('follows the table 0.5, 1.5, 3, 5, 8, 12, 17h', () => {
    const table = [0.5, 1.5, 3, 5, 8, 12, 17];
    table.forEach((hours, i) => {
      expect(planetLevel(hours * H, 'Moon')).toBe(i + 1);
      expect(planetLevel(hours * H - 1, 'Moon')).toBe(i);
    });
  });

  it('beyond the table, each gap grows by one hour more than the last: 23, 30, 38h', () => {
    expect(planetLevel(23 * H - 1, 'Moon')).toBe(7);
    expect(planetLevel(23 * H, 'Moon')).toBe(8);
    expect(planetLevel(30 * H, 'Moon')).toBe(9);
    expect(planetLevel(38 * H - 1, 'Moon')).toBe(9);
    expect(planetLevel(38 * H, 'Moon')).toBe(10);
  });
});

describe('levelProgress', () => {
  it('gives a planet’s level, its credited hours, the next threshold and the share of the way there', () => {
    const s = scenario(withPlanetTime({ Moon: 1.1 * H }));
    const p = levelProgress(s, 'Moon');
    expect(p).toMatchObject({ planet: 'Moon', level: 1, next: 1.5 });
    expect(p.hours).toBeCloseTo(1.1);
    expect(p.share).toBeCloseTo(0.6);
  });

  it('starts every planet at level 0, aiming at half an hour', () => {
    expect(levelProgress(initialState(), 'Moon')).toEqual({ planet: 'Moon', level: 0, hours: 0, next: 0.5, share: 0 });
  });
});

describe('allowance', () => {
  it('is derived from planet time: the opening base plus one per level, whatever the hive holds', () => {
    const s = scenario(withPlanetTime({ Moon: 1.5 * H }));
    expect(remaining(s, 'Moon')).toBe(3);
    expect(remaining(s, 'Sun')).toBe(1);
  });
});

/** A game with ☿ unsealed. */
const opened = (): GameState => scenario(unsealed('Mercury'));
/** `opened` with Writing ☽ (h1) and the one-time Re-attunement open, so it re-attunes outside the bivouac (spec 14). */
/** An old save's one-time Re-attunement, owed for a second habit on ☽, Writing (h1) among them. */
const reattuning = (): GameState =>
  scenario(
    unsealed('Mercury'),
    habit('Writing', 'Moon'),
    // As loaded from a save under the old rules: a second habit on ☽, which no play now makes.
    edited((s) => ({ ...s, habits: [...s.habits, { id: 'h2', name: 'Journal', planet: 'Moon', archived: false }], habitCount: 2, reattunement: true })),
  );

describe('crediting a planet', () => {
  it('30 credited minutes on a ☽ habit gives ☽ level 1 and ☽ allowance 2, and ☉ the same from all focus; ☿ is unchanged', () => {
    const s = advance(startFocus(opened(), 0), 1800, 'focus');
    expect(s.planetTime).toEqual({ Sun: 1800, Moon: 1800 });
    expect(planetLevel(s.planetTime.Moon ?? 0, 'Moon')).toBe(1);
    expect(remaining(s, 'Moon')).toBe(2);
    expect(remaining(s, 'Sun')).toBe(2);
    expect(remaining(s, 'Mercury')).toBe(1);
  });

  it('a new allowance is an unplaced glyph: Sol placed earlier stays, and one more can go', () => {
    let s = apply(initialState(), { type: 'place', variety: 'Sol', cell: { q: 2, r: 0 }, at: 0 });
    s = advance(startFocus(s, 0), 1800, 'focus');
    expect(placedCount(s.hive, 'Sun')).toBe(1);
    expect(remaining(s, 'Sun')).toBe(1);
  });

  it('paused focus credits no planet time', () => {
    let s = advanceTo(startFocus(initialState(), 0), 0);
    s = apply(s, { type: 'pause', at: 0 });
    s = advanceTo(s, 600_000);
    expect(s.planetTime).toEqual({});
  });

  /** An untimed ☽ session hidden for 1 810 s (away time), ended; the habit then re-attuned to ☿ before the report. */
  const hiddenThenReattuned = () => {
    const s = apply(hiddenFocus(reattuning(), 0, 1810), { type: 'endFocus', at: 1_810_000 });
    return apply(s, { type: 'reattune', habit: 'h1', planet: 'Mercury', at: 1_810_000 });
  };

  it('provisional time confirmed as Working credits the planet it was earned on, and ☉', () => {
    const s = apply(hiddenThenReattuned(), { type: 'answerHonesty', working: true, at: 1_900_000 });
    expect(s.planetTime).toEqual({ Sun: 1810, Moon: 1810 });
    expect(remaining(s, 'Moon')).toBe(2);
    expect(remaining(s, 'Mercury')).toBe(1);
  });

  it('hidden time re-attuned mid-focus levels the Hour and ☉ with all of it once Working; Dignity settles on the habit’s planet (spec 15)', () => {
    let s = apply(startFocus(reattuning(), 0), { type: 'hide', at: 0 });
    s = advance(s, 600, 'focus');
    s = apply(s, { type: 'reattune', habit: 'h1', planet: 'Mercury', at: 600_000 });
    s = advance(s, 1200, 'focus');
    s = apply(s, { type: 'endFocus', at: 1_800_000 });
    s = apply(s, { type: 'answerHonesty', working: true, at: 1_800_000 });
    expect(s.planetTime).toEqual({ Sun: 1800, Moon: 1800 });
    // The trusted part joins Dignity as the session ends, on the planet the habit holds then.
    expect(s.dignity).toEqual({ Mercury: 1800 });
    expect(s.credited).toBe(1800);
  });

  it('provisional time answered Not working credits no planet', () => {
    const s = apply(hiddenThenReattuned(), { type: 'answerHonesty', working: false, at: 1_900_000 });
    expect(s.planetTime).toEqual({});
    expect(remaining(s, 'Sun')).toBe(1);
    expect(remaining(s, 'Moon')).toBe(1);
  });

  it('after re-attuning, earned level stays where it was, and the Hour, not the habit, takes new time (spec 15)', () => {
    let s = advance(startFocus(reattuning(), 0), 1800, 'focus');
    s = apply(s, { type: 'endFocus', at: 1_800_000 });
    s = apply(s, { type: 'reattune', habit: 'h1', planet: 'Mercury', at: 1_800_000 });
    s = advance(startFocus(s, 1_800_000), 600, 'focus');
    // The plan's Hour is still ☽: re-attuning the habit leaves it.
    expect(s.planetTime).toEqual({ Sun: 2400, Moon: 2400 });
    expect(planetLevel(s.planetTime.Moon!, 'Moon')).toBe(1);
    s = advance(apply(apply(s, { type: 'endFocus', at: 2_400_000 }), { type: 'beginFocus', habit: 'h1', minutes: 25, hour: 'Mercury', at: 2_400_000 }), 600, 'focus');
    expect(s.planetTime).toEqual({ Sun: 3000, Moon: 2400, Mercury: 600 });
  });
});
