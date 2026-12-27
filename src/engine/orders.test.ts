import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, aimReadout, initialState, permits, strikes, type GameState } from './engine';
import { D } from './num';
import { acted, focusing, habited } from './cadence.test-helper';
import { alsoHeld, army, crafted, raised, trained } from './ground.test-helper';

const MIN = 60_000;

describe('the aim in play (spec 04, Orders)', () => {
  it('is set in tending: it waits for the end of focus and of a breather, and an hour of tending leaves the hive as it was', () => {
    expect(permits(focusing(25), { type: 'setAim', aim: 'heart' })).toEqual({ waits: 'focus' });
    // A 50-minute session banks a 10-minute breather.
    const ended = acted(advanceTo(focusing(50), 50 * MIN), { type: 'endFocus', at: 50 * MIN }, { type: 'dismiss', at: 50 * MIN }, { type: 'takeBreather', at: 50 * MIN });
    expect(permits(ended, { type: 'setAim', aim: 'heart' })).toEqual({ waits: 'breather' });
    const s = acted(habited(), { type: 'setAim', aim: 'deposits', at: 0 });
    expect(advance(s, 3600, 'tending')).toBe(s);
    expect(apply(s, { type: 'setAim', aim: 'deposits', at: 0 })).toBe(s);
  });

  it('acts from the next played second: on Propylaia an aim of heart strikes 2,0 first, where wide strikes 1,1 first', () => {
    // 100 bees: 28 soldiers fill every edge. 2,0 is nearest the shell's heart; under wide 1,1 leads.
    const base = army(crafted({}, 100, 'propylaia'));
    const heart = acted(base, { type: 'setAim', aim: 'heart', at: 0 });
    expect(Object.keys(strikes(heart))[0]).toBe('2,0');
    expect(Object.keys(strikes(base))[0]).toBe('1,1');
    const at2 = { ...heart, map: { ...heart.map, cells: { ...heart.map.cells, '2,0': { ...heart.map.cells['2,0']!, hold: D(2) } } } };
    expect(advance(at2, 1, 'focus').map.cells['2,0']!.side).toBe('hive');
  });
});

describe('the aim’s readout (spec 04, Orders)', () => {
  const read = (s: GameState): string => {
    const r = aimReadout(s);
    return `${r.name} · ${r.value} · ${r.effect}`;
  };

  it('names the depth of the first cell struck in the aim’s order', () => {
    expect(read(army(crafted({}, 12, 'propylaia'), 4))).toBe('Aim · wide · striking depth 2');
    // Propylaia held to its door, 3,0, by hand: 3 soldiers across the one edge into its Malphas door cell 4,0 (depth 4).
    // 3 × 1.08 can't beat the 11 it recovers: nothing is struck.
    const door = alsoHeld(army(crafted({}, 100, 'propylaia'), 3), '2,-2', '3,-2', '2,-1', '2,0', '1,1', '0,2', '1,2', '3,0');
    expect(read(door)).toBe('Aim · wide · nothing to strike');
    // With as many again, an armoury at level 6 and the door's cell built up, they beat it.
    const strong = { ...raised(trained(door, { soldiers: 6 }), { armoury: 5 }), levels: { '3,0': { level: 5, work: 0 } } };
    expect(read(strong)).toBe('Aim · wide · striking depth 4');
  });

  it('says so when nothing is struck: a new game has no soldiers', () => {
    expect(read(initialState(5))).toBe('Aim · wide · nothing to strike');
  });
});
