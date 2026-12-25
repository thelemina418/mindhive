/**
 * The hive's wax against her husks (spec 02, The tended hive, Push back;
 * spec 04, Orders, Walls to keep; #344):
 * her alarm, the layers, the scaffolds, the walls a cell just taken starts
 * with, and a building stopping when she takes its cell (spec 09, Lost ground).
 */
import { describe, expect, it } from 'vitest';
import { advance, alarm, alarmReadout, distance, freeCell, frontWalls, hatchingNow, HEART, heartOf, hiveFront, honeyRate, initialState, layingNow, mapCells, permits, scaffoldPrice, shellById, startToHer, stopped, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { alsoHeld, army, trained } from './ground.test-helper';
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
    // 12 workers, 3 of them laying: the other 9 make 0.1 honey/s each on plain ground.
    expect(honeyRate(s).toNumber()).toBeCloseTo(0.9, 9);
    expect(honeyRate(initialState(5, 'lilith')).toNumber()).toBeCloseTo(1.2, 9);
  });

  it('each lays 0.3 wax a second, ×1.16 a level of its cell, for no honey', () => {
    const s = short();
    expect(played(s, 1).walls[first(s)]!.wax).toBeCloseTo(100 + 3 * 0.3, 9);
    const high = { ...s, levels: { [first(s)]: { level: 5, work: 0 } } };
    expect(played(high, 1).walls[first(s)]!.wax).toBeCloseTo(100 + 3 * 0.3 * 1.16 ** 5, 9);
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
    // 160 + a second's honey (12 workers × 0.1) − 14.
    expect(s.honey.toNumber()).toBeCloseTo(160 + 1.2 - 14, 9);
  });

  it('waits while the honey doesn’t cover it, and raises none past the walls kept', () => {
    // 5 honey, set by hand: no action spends a new attempt's 160 below 40 (a building's first level is 120).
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
  const nearly = (state: GameState, key: string): GameState => {
    const s = army(state, 4);
    // A beeline of that one cell, so the soldiers strike it first.
    const r = acted(s, { type: 'setBeeline', beeline: [key], at: 0 });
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

  it('starts with walls for one husk at her alarm as Vigil raises it (spec 06, Vows in levels)', () => {
    const s = { ...initialState(5, 'lilith'), vows: { vigil: 1 } };
    expect(alarm(s)).toBe(3);
    const key = frontCellNearest(s);
    const taken = played(nearly(acted(s, { type: 'setKeep', keep: 0, at: 0 }), key), 1);
    expect(alarm(taken)).toBe(4);
    // Enough for a husk at alarm 4 (128 wax): two full walls.
    expect(taken.walls[key]).toEqual({ wax: 200, scaffolds: 2 });
    expect(frontWalls(taken).find((w) => w.key === key)?.stands).toBe(true);
  });
});

/** The cell of hers on the front nearest her heart, then by key. */
function frontCellNearest(s: GameState): string {
  const front = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && hiveFront(s).some((h) => distance(LILITH, h, k) === 1));
  return front.sort((a, b) => distance(LILITH, a, HER_HEART) - distance(LILITH, b, HER_HEART) || (a < b ? -1 : 1))[0]!;
}

describe('a building on a cell she takes (spec 09, Lost ground)', () => {
  /** A new Lilith attempt with a nursery at level 2, and 5 nurses in it, on the cell her first husk strikes, its walls bare and none kept. */
  const exposed = (): { s: GameState; key: string } => {
    const s0 = initialState(5, 'lilith');
    const key = first(s0);
    const nursed = trained({ ...s0, hive: { ...s0.hive, brood: 20 } }, { nurses: 5 });
    const at = { ...nursed, buildings: { ...nursed.buildings, nursery: { level: 2, cell: key } } };
    return { s: acted({ ...at, walls: { ...at.walls, [key]: { wax: 0, scaffolds: 0 } } }, { type: 'setKeep', keep: 0, at: 0 }, { type: 'setWant', caste: 'nurses', want: 5, at: 0 }), key };
  };
  const arrives = (key: string): number => 240 + 2 * distance(LILITH, HER_HEART, key) - 1;

  it('stops, keeping its level, its cell and its bees, which add nothing', () => {
    const { s, key } = exposed();
    const before = played(s, arrives(key) - 1);
    expect(stopped(before, 'nursery')).toBe(false);
    expect(hatchingNow(before)).toBeGreaterThan(hatchingNow(before, 0));
    const lost = played(s, arrives(key));
    expect(lost.map.cells[key]!.side).toBe('shell');
    expect(stopped(lost, 'nursery')).toBe(true);
    expect(lost.buildings.nursery).toEqual({ level: 2, cell: key });
    expect(lost.hive.trained.nurses).toBe(5);
    expect(hatchingNow(lost)).toBe(hatchingNow(lost, 0));
    expect(lost.hive.buildingsLost.nursery).toBe(1);
  });

  it('works again at its level when the hive retakes the cell, or in tending when it is moved', () => {
    const { s, key } = exposed();
    const lost = played(s, arrives(key));
    const lined = acted(army(lost, 4), { type: 'setBeeline', beeline: [key], at: 0 });
    const back = played({ ...lined, map: { ...lined.map, cells: { ...lined.map.cells, [key]: { ...lined.map.cells[key]!, hold: D(0.01) } } } }, 1);
    expect(back.map.cells[key]!.side).toBe('hive');
    expect(stopped(back, 'nursery')).toBe(false);
    expect(back.buildings.nursery).toEqual({ level: 2, cell: key });
    const moved = acted(lost, { type: 'moveBuilding', building: 'nursery', to: freeCell(lost)!, at: 0 });
    expect(stopped(moved, 'nursery')).toBe(false);
    expect(hatchingNow(moved)).toBeGreaterThan(hatchingNow(moved, 0));
  });
});
