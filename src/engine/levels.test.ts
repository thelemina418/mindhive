import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, initialState, levelProgress, placedCount, planetLevel, remaining } from './engine';
import { startFocus } from './focus.test-helper';

const H = 3600;

describe('planetLevel', () => {
  it('is 0 below half an hour and 1 at half an hour', () => {
    expect(planetLevel(0)).toBe(0);
    expect(planetLevel(0.5 * H - 1)).toBe(0);
    expect(planetLevel(0.5 * H)).toBe(1);
  });

  it('follows the table 0.5, 1.5, 3, 5, 8, 12, 17h', () => {
    const table = [0.5, 1.5, 3, 5, 8, 12, 17];
    table.forEach((hours, i) => {
      expect(planetLevel(hours * H)).toBe(i + 1);
      expect(planetLevel(hours * H - 1)).toBe(i);
    });
  });

  it('beyond the table, each gap grows by one hour more than the last: 23, 30, 38h', () => {
    expect(planetLevel(23 * H - 1)).toBe(7);
    expect(planetLevel(23 * H)).toBe(8);
    expect(planetLevel(30 * H)).toBe(9);
    expect(planetLevel(38 * H - 1)).toBe(9);
    expect(planetLevel(38 * H)).toBe(10);
  });
});

describe('levelProgress', () => {
  it('gives a planet’s level, its credited hours, the next threshold and the share of the way there', () => {
    const s = { ...initialState(), planetTime: { Sun: 1.1 * H } };
    const p = levelProgress(s, 'Sun');
    expect(p).toMatchObject({ planet: 'Sun', level: 1, next: 1.5 });
    expect(p.hours).toBeCloseTo(1.1);
    expect(p.share).toBeCloseTo(0.6);
  });

  it('starts every planet at level 0, aiming at half an hour', () => {
    expect(levelProgress(initialState(), 'Moon')).toEqual({ planet: 'Moon', level: 0, hours: 0, next: 0.5, share: 0 });
  });
});

describe('allowance', () => {
  it('is derived from planet time: the opening base plus one per level, whatever the hive holds', () => {
    const s = { ...initialState(), planetTime: { Sun: 1.5 * H } };
    expect(remaining(s, 'Sun')).toBe(3);
    expect(remaining(s, 'Moon')).toBe(1);
  });
});

describe('crediting a planet', () => {
  it('30 credited minutes on a ☉ habit gives ☉ level 1 and ☉ allowance 2; ☽ is unchanged', () => {
    const s = advance(startFocus(initialState(), 0), 1800, 'focus');
    expect(s.planetTime).toEqual({ Sun: 1800 });
    expect(planetLevel(s.planetTime.Sun ?? 0)).toBe(1);
    expect(remaining(s, 'Sun')).toBe(2);
    expect(remaining(s, 'Moon')).toBe(1);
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

  /** A ☉ session with 30 minutes hidden, ended; the habit then re-attuned to ☽ before the report. */
  const hiddenThenReattuned = () => {
    let s = apply(startFocus(initialState(), 0), { type: 'hide', at: 0 });
    s = advance(s, 1800, 'focus');
    s = apply(s, { type: 'endFocus', at: 1_800_000 });
    return apply(s, { type: 'reattune', habit: 'h1', planet: 'Moon', at: 1_800_000 });
  };

  it('provisional time confirmed as Working credits the planet it was earned on', () => {
    const s = apply(hiddenThenReattuned(), { type: 'answerHonesty', working: true, at: 1_900_000 });
    expect(s.planetTime).toEqual({ Sun: 1800 });
    expect(remaining(s, 'Sun')).toBe(2);
  });

  it('hidden time re-attuned mid-focus credits each planet the time earned on it, once Working', () => {
    let s = apply(startFocus(initialState(), 0), { type: 'hide', at: 0 });
    s = advance(s, 600, 'focus');
    s = apply(s, { type: 'reattune', habit: 'h1', planet: 'Moon', at: 600_000 });
    s = advance(s, 1200, 'focus');
    s = apply(s, { type: 'endFocus', at: 1_800_000 });
    s = apply(s, { type: 'answerHonesty', working: true, at: 1_800_000 });
    expect(s.planetTime).toEqual({ Sun: 600, Moon: 1200 });
    expect(s.credited).toBe(1800);
  });

  it('provisional time answered Not working credits no planet', () => {
    const s = apply(hiddenThenReattuned(), { type: 'answerHonesty', working: false, at: 1_900_000 });
    expect(s.planetTime).toEqual({});
    expect(remaining(s, 'Sun')).toBe(1);
  });

  it('after re-attuning, earned time stays on the old planet and new time goes to the new one', () => {
    let s = advance(startFocus(initialState(), 0), 1800, 'focus');
    s = apply(s, { type: 'endFocus', at: 1_800_000 });
    s = apply(s, { type: 'reattune', habit: 'h1', planet: 'Moon', at: 1_800_000 });
    s = advance(startFocus(s, 1_800_000), 600, 'focus');
    expect(s.planetTime).toEqual({ Sun: 1800, Moon: 600 });
    expect(planetLevel(s.planetTime.Sun!)).toBe(1);
  });
});
