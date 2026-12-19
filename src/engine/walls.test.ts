/**
 * The hive's wax against her husks (spec 02, The tended hive, Push back;
 * spec 04, Orders, Walls to keep, and Building kinds, the chandlery; #344):
 * her alarm, the layers, the scaffolds, the walls a cell just taken starts
 * with, and a building standing down when she takes its cell back.
 */
import { describe, expect, it } from 'vitest';
import { advance, alarm, alarmReadout, distance, frontWalls, HEART, heartOf, hiveFront, honeyRate, initialState, layingNow, mapCells, permits, scaffoldPrice, shellById, startToHer, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld } from './ground.test-helper';
import { D } from './num';

const LILITH = shellById('lilith');
const HER_HEART = heartOf(LILITH);

/** `state` after `seconds` of visible focus played. */
const played = (state: GameState, seconds: number): GameState => advance(state, seconds, 'focus');

/** The cell a new Lilith attempt's husks strike first: the nearest her heart of the cells beside the Heart, then by key. */
const first = (state: GameState): string =>
  hiveFront(state)
    .filter((k) => k !== HEART)
    .sort((a, b) => distance(LILITH, a, HER_HEART) - distance(LILITH, b, HER_HEART) || (a < b ? -1 : 1))[0]!;

describe('her alarm (spec 02, Push back, Alarm)', () => {
  it('starts at 0, the hive’s first ground 16 cells from her heart along the ground', () => {
    expect(startToHer(LILITH)).toBe(16);
    expect(alarm(initialState(5, 'lilith'))).toBe(0);
  });

  it('rises a step for each cell nearer her heart the hive holds, and falls when she takes the ground back', () => {
    const s = initialState(5, 'lilith');
    const near = mapCells(LILITH).map((p) => p.key).find((k) => distance(LILITH, k, HER_HEART) === 13 && s.map.cells[k]!.side === 'shell')!;
    const held = alsoHeld(s, near);
    expect(alarm(held)).toBe(3);
    expect(alarm(s)).toBe(0);
  });

  it('reaches at most 15, beside her heart: a husk every 2:32 taking 250, its next step never sent, since taking her heart ends the attempt', () => {
    const s0 = initialState(5, 'lilith');
    const all = alsoHeld(s0, ...mapCells(LILITH).map((p) => p.key).filter((k) => k !== HER_HEART));
    const r = alarmReadout(all)!;
    expect(r.alarm).toBe(15);
    expect(r.every).toBeCloseTo(240 * 0.97 ** 15, 9);
    expect(Math.round(r.every)).toBe(152);
    expect(r.takes).toBe(250);
    expect(r.next).toEqual({ every: 240 * 0.97 ** 16, takes: 266 });
  });

  it('is none on Propylaia, who sends no husks', () => {
    expect(alarmReadout(initialState(5))).toBeNull();
    expect(alarm(alsoHeld(initialState(5), '3,0', '4,0'))).toBe(0);
  });
});

describe('laying (spec 02, Push back, Laying)', () => {
  /** A new Lilith attempt with the first cell’s walls short: two scaffolded walls, one of them full. */
  const short = (): GameState => {
    const s = initialState(5, 'lilith');
    return { ...s, walls: { ...s.walls, [first(s)]: { wax: 100, scaffolds: 2 } } };
  };

  it('takes up to 3 workers to a cell with a scaffolded wall short of full, before any worker makes honey', () => {
    const s = short();
    expect(layingNow(s)).toEqual([{ key: first(s), layers: 3 }]);
    // 6 workers, 3 of them laying: the other 3 make 0.1 honey/s each on plain ground.
    expect(honeyRate(s).toNumber()).toBeCloseTo(0.3, 9);
    expect(honeyRate(initialState(5, 'lilith')).toNumber()).toBeCloseTo(0.6, 9);
  });

  it('each lays 0.3 wax a second × its cell’s warmth × wax processing, for no honey', () => {
    const s = short();
    // A cell beside the Heart at level 0: warmth 0.7.
    expect(played(s, 1).walls[first(s)]!.wax).toBeCloseTo(100 + 3 * 0.3 * 0.7, 9);
    // A level of wax processing, bought with 88 of the 160 honey a new attempt starts with: × 1.05.
    const processed = acted(s, { type: 'buyLevel', kind: 'waxProcessing', at: 0 });
    expect(processed.strength.levels.waxProcessing).toBe(1);
    expect(played(processed, 1).walls[first(s)]!.wax).toBeCloseTo(100 + 3 * 0.3 * 0.7 * 1.05, 9);
  });

  it('fills a wall no further than its scaffold: a full cell takes no layers', () => {
    expect(layingNow(initialState(5, 'lilith'))).toEqual([]);
  });
});

describe('scaffolds (spec 02, Push back, Scaffolds)', () => {
  it('cost 8, 10 and 14 for a cell’s first three walls at alarm 0; 1,685 for the first and 6,257 for the sixth at alarm 15', () => {
    const husks = shellById('lilith').husks!;
    expect([1, 2, 3].map((n) => scaffoldPrice(husks, n, 0))).toEqual([8, 10, 14]);
    expect([scaffoldPrice(husks, 1, 15), scaffoldPrice(husks, 6, 15)]).toEqual([1685, 6257]);
  });

  /** A new Lilith attempt, with the 160 honey it starts with, and the first cell holding two full walls. */
  const two = (): GameState => {
    const s = initialState(5, 'lilith');
    return { ...s, walls: { ...s.walls, [first(s)]: { wax: 200, scaffolds: 2 } } };
  };

  it('raises the next as soon as the honey in hand covers it, on a cell whose walls are full and fewer than it keeps', () => {
    const s = played(two(), 1);
    expect(s.walls[first(s)]).toMatchObject({ scaffolds: 3 });
    // 160 + a second's honey (6 workers × 0.1) − 14.
    expect(s.honey.toNumber()).toBeCloseTo(160 + 0.6 - 14, 9);
  });

  it('waits while the honey doesn’t cover it, and raises none past the walls kept', () => {
    // 5 honey, set by hand: no action spends a new attempt's 160 below 72 (its cheapest buy is a level at 88).
    expect(played({ ...two(), honey: D(5) }, 1).walls[first(initialState(5, 'lilith'))]).toEqual({ wax: 200, scaffolds: 2 });
    const kept = acted(two(), { type: 'setKeep', keep: 2, at: 0 });
    expect(played(kept, 60).walls[first(kept)]).toEqual({ wax: 200, scaffolds: 2 });
  });
});

describe('walls to keep (spec 04, Orders, Walls to keep)', () => {
  it('keeps every wall a cell can hold to begin with; a number or every wall is set in tending, and not on Propylaia', () => {
    const s = initialState(5, 'lilith');
    expect(s.orders.keep).toBe('all');
    const three = acted(s, { type: 'setKeep', keep: 3, at: 0 });
    expect(three.orders.keep).toBe(3);
    expect(acted(three, { type: 'setKeep', keep: 'all', at: 0 }).orders.keep).toBe('all');
    expect(permits(s, { type: 'setKeep', keep: 'all' })).toEqual({ refused: true });
    expect(permits(s, { type: 'setKeep', keep: -1 })).toEqual({ refused: true });
    expect(permits(s, { type: 'setKeep', keep: 1.5 })).toEqual({ refused: true });
    expect(permits(initialState(5), { type: 'setKeep', keep: 3 })).toEqual({ refused: true });
  });
});

describe('a cell just taken (spec 02, Push back)', () => {
  /** `s` with her cell `key`, on the front, struck down by hand to a hold the soldiers take in the next second. */
  const nearly = (s: GameState, key: string): GameState => {
    // The rally marker on it, so the soldiers strike it first.
    const r = acted(s, { type: 'setRally', rally: key, at: 0 });
    return { ...r, map: { ...r.map, cells: { ...r.map.cells, [key]: { ...r.map.cells[key]!, hold: D(0.01) } } } };
  };

  it('starts with walls enough for one husk as her alarm then stands, full, its scaffolds given', () => {
    const s = initialState(5, 'lilith');
    // The front cell nearest her heart: taking it raises the alarm to 1, a husk taking 106 wax, so 2 walls.
    const key = frontCellNearest(s);
    const taken = played(nearly(s, key), 1);
    expect(taken.map.cells[key]!.side).toBe('hive');
    expect(alarm(taken)).toBe(1);
    // Two full walls; and, the walls full and fewer than kept, the hive raises the third's scaffold in the same second.
    expect(taken.walls[key]).toEqual({ wax: 200, scaffolds: 3 });
  });

  it('starts with one more wall for each chandlery level, never more than a cell can hold', () => {
    const s = initialState(5, 'lilith');
    const key = frontCellNearest(s);
    const placed = acted(s, { type: 'place', kind: 'chandlery', cell: farFrom(s, key), at: 0 });
    const taken = played(nearly(placed, key), 1);
    expect(taken.walls[key]).toEqual({ wax: 300, scaffolds: 4 });
    expect(frontWalls(taken).find((w) => w.key === key)).toMatchObject({ full: 3, scaffolds: 4, holds: 4, stands: true });
  });

  it('starts with no walls under the Unwalled vow (spec 06, Vows), its chandleries’ wall too, the hive scaffolding it after as any cell', () => {
    const s = { ...initialState(5, 'lilith'), vows: ['unwalled' as const] };
    const key = frontCellNearest(s);
    const bare = played(nearly(acted(s, { type: 'setKeep', keep: 0, at: 0 }), key), 1);
    expect(bare.map.cells[key]!.side).toBe('hive');
    expect(bare.walls[key]).toEqual({ wax: 0, scaffolds: 0 });
    const chandlered = acted(s, { type: 'place', kind: 'chandlery', cell: farFrom(s, key), at: 0 });
    expect(played(nearly(chandlered, key), 1).walls[key]!.wax).toBe(0);
    // Every wall kept: its first scaffold (8 honey at alarm 0, 9 at 1) is raised in the same second, and laid from the next.
    const kept = played(nearly(s, key), 1);
    expect(kept.walls[key]).toEqual({ wax: 0, scaffolds: 1 });
  });
});

/** The cell of hers on the front nearest her heart, then by key. */
function frontCellNearest(s: GameState): string {
  const front = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && hiveFront(s).some((h) => distance(LILITH, h, k) === 1));
  return front.sort((a, b) => distance(LILITH, a, HER_HEART) - distance(LILITH, b, HER_HEART) || (a < b ? -1 : 1))[0]!;
}

/** A held cell other than the Heart and not beside `key`. */
const farFrom = (s: GameState, key: string): string => Object.keys(s.map.cells).find((k) => k !== HEART && s.map.cells[k]!.side === 'hive' && distance(LILITH, k, key) > 1)!;

describe('a building on a cell she takes back (spec 04, The allowance, placement and sites)', () => {
  /** A new Lilith attempt with a nursery at level 2 on the cell her first husk strikes, its walls bare and none kept, 3 nurses in it and its next level ordered. */
  const exposed = (): { s: GameState; key: string } => {
    const s0 = initialState(5, 'lilith');
    const key = first(s0);
    const placed = acted({ ...s0, hive: { ...s0.hive, brood: 20 } }, { type: 'place', kind: 'nursery', cell: key, at: 0 }, { type: 'setKeep', keep: 0, at: 0 });
    const s = { ...placed, walls: { ...placed.walls, [key]: { wax: 0, scaffolds: 0 } }, buildingLevels: { [key]: { level: 2, work: 100 } }, hive: { ...placed.hive, nurses: 6 }, orders: { ...placed.orders, buildUp: [key] } };
    return { s, key };
  };
  const arrives = (key: string): number => 240 + 2 * distance(LILITH, HER_HEART, key) - 1;

  it('stands down to a site, keeping its level and its points, out of the build-up order; the nurses past the room left are workers again', () => {
    const { s, key } = exposed();
    const lost = played(s, arrives(key));
    const before = played(s, arrives(key) - 1);
    expect(lost.map.cells[key]!.side).toBe('shell');
    expect(lost.buildings[key]).toBeUndefined();
    expect(lost.sites[key]).toBe('nursery');
    // The work its builders did toward level 3 before she struck is kept too.
    expect(before.buildingLevels[key]!.level).toBe(2);
    expect(lost.buildingLevels[key]).toEqual(before.buildingLevels[key]);
    expect(lost.orders.buildUp).toEqual([]);
    expect(lost.hive.nurses).toBe(0);
    expect(lost.hive.buildingsLost.nursery).toBe(1);
    expect(permits(lost, { type: 'place', kind: 'armoury', cell: farFrom(lost, key) })).toEqual({ refused: true });
  });

  it('rises again at its level when the hive retakes the cell', () => {
    const { s, key } = exposed();
    const lost = played(s, arrives(key));
    const rallied = acted(lost, { type: 'setRally', rally: key, at: 0 });
    const nearly = { ...rallied, map: { ...rallied.map, cells: { ...rallied.map.cells, [key]: { ...rallied.map.cells[key]!, hold: D(0.01) } } } };
    const back = played(nearly, 1);
    expect(back.map.cells[key]!.side).toBe('hive');
    expect(back.buildings[key]).toBe('nursery');
    expect(back.sites[key]).toBeUndefined();
    expect(back.buildingLevels[key]).toEqual(lost.buildingLevels[key]);
  });
});
