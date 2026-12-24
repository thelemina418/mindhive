import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, initialState, ordersReadout, permits, strikes, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { alsoHeld, crafted } from './ground.test-helper';

const MIN = 60_000;

describe('the caste mix (spec 04, Orders)', () => {
  it('refuses a share off its 5% steps or outside 0–100, or the share it already has', () => {
    const s = habited();
    for (const soldiers of [33, -5, 105, 2.5, Number.NaN]) expect(permits(s, { type: 'setCastes', soldiers })).toEqual({ refused: true });
    // A new attempt's share is 40%.
    expect(permits(s, { type: 'setCastes', soldiers: 40 })).toEqual({ refused: true });
    expect(permits(s, { type: 'setCastes', soldiers: 0 })).toBe(true);
    expect(permits(s, { type: 'setCastes', soldiers: 100 })).toBe(true);
  });

  it('waits for the end of focus and of a breather', () => {
    expect(permits(focusing(25), { type: 'setCastes', soldiers: 50 })).toEqual({ waits: 'focus' });
    expect(permits(focusing(25), { type: 'setAim', aim: 'heart' })).toEqual({ waits: 'focus' });
    // A 50-minute session banks a 10-minute breather.
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'takeBreather', at: 50 * MIN });
    expect(ended.session.mode).toBe('breather');
    expect(permits(ended, { type: 'setCastes', soldiers: 50 })).toEqual({ waits: 'breather' });
    expect(permits(ended, { type: 'setAim', aim: 'heart' })).toEqual({ waits: 'breather' });
  });

  it('leaves a frozen hive exactly as it was through an hour of tending', () => {
    const s = acted(habited(), { type: 'setCastes', soldiers: 80, at: 0 }, { type: 'setAim', aim: 'deposits', at: 0 });
    expect(advance(s, 3600, 'tending')).toBe(s);
    expect(apply(s, { type: 'setCastes', soldiers: 80, at: 0 })).toBe(s);
  });
});

describe('the aim in play (spec 04, The tended hive, Orders)', () => {
  it('acts from the next played second: on Propylaia an aim of heart strikes 2,0 first, where wide strikes 1,1 first', () => {
    // 100 bees, none kept: 38 soldiers fill every edge. 2,0 is nearest her heart; under wide 1,1 leads.
    const base = crafted({}, 100, 'propylaia');
    const heart = acted(base, { type: 'setAim', aim: 'heart', at: 0 });
    expect(Object.keys(strikes(heart))[0]).toBe('2,0');
    expect(Object.keys(strikes(base))[0]).toBe('1,1');
    const at2 = { ...heart, map: { ...heart.map, cells: { ...heart.map.cells, '2,0': { ...heart.map.cells['2,0']!, hold: D(2) } } } };
    expect(advance(at2, 1, 'focus').map.cells['2,0']!.side).toBe('hive');
  });
});

/** The orders' readouts as the panel shows them, `name · value · effect`. */
const readouts = (s: GameState): string[] => {
  const r = ordersReadout(s);
  return [r.castes, r.aim].map((x) => `${x.name} · ${x.value} · ${x.effect}`);
};

describe('the orders’ readouts (spec 04, Orders)', () => {
  it('reads a new game’s orders: 4 soldiers striking the shallowest ground', () => {
    // 12 bees, 2 of them builders: 40% of the pool of 10 is 4 soldiers, across one edge into 1,1 at warmth 0.7.
    expect(readouts(initialState(5))).toEqual(['Soldiers · 40% · 4 · strike 2.8/s', 'Aim · wide · striking depth 2']);
  });

  it('names the depth of the first cell struck in the aim’s order, and the strike per second now', () => {
    // Propylaia held to her door, 3,0, by hand, with 100 bees: 4 soldiers, what the front can use, across the one edge into her Malphas door
    // cell 4,0 (depth 4). Cold, 4 × 0.343 can't beat the 3.75 it recovers: nothing is struck.
    const door = alsoHeld(crafted({}, 100, 'propylaia'), '2,-2', '3,-2', '2,-1', '2,0', '1,1', '0,2', '1,2', '3,0');
    expect(readouts(door)).toEqual(['Soldiers · 40% · 4 · strike 0/s', 'Aim · wide · nothing to strike']);
    // Built up to level 3 on the way, with 10 levels of stingers, they beat it.
    const warm = { ...door, strength: { ...door.strength, levels: { ...door.strength.levels, stingers: 10 } }, levels: Object.fromEntries(['1,0', '2,0', '3,0'].map((k) => [k, { level: 3, work: 0 }])) };
    expect(readouts(warm)).toEqual(['Soldiers · 40% · 4 · strike 5.4/s', 'Aim · wide · striking depth 4']);
  });

  it('says so when nothing is struck', () => {
    // Every front cell is struck while there are soldiers (#340): with the share at 0% there are none.
    const s = acted(habited(), { type: 'setCastes', soldiers: 0, at: 0 });
    expect(readouts(s)).toEqual(['Soldiers · 0% · 0 · strike 0/s', 'Aim · wide · nothing to strike']);
  });
});
