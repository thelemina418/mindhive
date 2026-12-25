/**
 * Her push back (spec 02, The tended hive, Push back; Lilith as played;
 * #344): her husks against the hive's wax, the alarm that quickens them,
 * the walls the workers lay and the scaffolds the hive raises for honey.
 */
import { describe, expect, it } from 'vitest';
import { advance, depthOf, distance, fullShellHold, demonsOf, HEART, heartOf, hiveFront, huskEvery, huskTakes, initialState, layingNow, layOut, scaffoldPrice, shellById, startToHer, TUNING, type GameState } from './engine';
import { unscouted } from './ground.test-helper';

const LILITH = shellById('lilith');

describe('Lilith as played (spec 02, Lilith as played)', () => {
  it('holds 1,000 × 1.055 a cell of depth, her heart ×1.5, a Malphas ×1.5', () => {
    expect(fullShellHold(LILITH, '2,0').toNumber()).toBeCloseTo(1000 * 1.055 ** 2, 6);
    expect(fullShellHold(LILITH, heartOf(LILITH)).toNumber()).toBeCloseTo(1000 * 1.055 ** depthOf(LILITH, heartOf(LILITH)) * 1.5, 6);
    expect(fullShellHold(LILITH, '8,0').toNumber()).toBeCloseTo(1000 * 1.055 ** depthOf(LILITH, '8,0') * 1.5, 6);
  });

  it('stands her demons and fixes her deposits, as every played attempt met them', () => {
    expect(demonsOf(LILITH)).toEqual({ '6,0': 'buer', '8,0': 'malphas', '10,0': 'bael', '11,-1': 'buer' });
    for (const seed of [1, 5, 99]) {
      const cells = layOut(seed, LILITH).cells;
      const deposits = Object.fromEntries(Object.entries(cells).filter(([, c]) => c.yield > 1).map(([k, c]) => [k, c.yield]));
      expect(deposits).toEqual({ '3,-3': 4, '1,2': 4, '6,-1': 8, '4,3': 4, '10,-2': 4, '9,1': 8, '12,-1': 4 });
    }
  });

  it('sends husks, where Propylaia sends none (a value in her table)', () => {
    expect(LILITH.husks).toEqual({ every: 240, quicken: 0.97, fly: 2, takes: 100, harder: 1.063, back: 0.5, scaffold: 8, dearer: 0.5 });
    expect(shellById('propylaia').husks).toBeNull();
    expect(initialState(5, 'lilith').map.cells['1,0']!.side).toBe('hive');
  });
});

describe('her husks past Lilith (#352)', () => {
  it('are derived from Lilith’s: at her heart they come slower by `ladder.husks.every` a place and her scaffolds are as much dearer as Lilith’s at hers, a husk takes and a scaffold costs more a place', () => {
    const lilith = LILITH.husks!;
    const reach = startToHer(LILITH);
    for (const id of ['gamaliel', 'choronzon', 'thaumiel', 'shell-12'] as const) {
      const shell = shellById(id);
      const husks = shell.husks!;
      const hers = startToHer(shell);
      expect(huskEvery(husks, hers) / TUNING.ladder.husks.every ** shell.place, id).toBeCloseTo(huskEvery(lilith, reach), 6);
      expect(huskTakes(husks, hers) / husks.takes, id).toBeCloseTo(lilith.harder ** reach, 2);
      expect(scaffoldPrice(husks, 1, hers) / husks.scaffold, id).toBeCloseTo(scaffoldPrice(lilith, 1, reach) / lilith.scaffold, 0);
      expect(husks.takes, id).toBeCloseTo(lilith.takes * TUNING.ladder.husks.takes ** shell.place, 6);
      expect(husks.scaffold, id).toBeCloseTo(lilith.scaffold * TUNING.ladder.husks.scaffold ** shell.place, 6);
      expect(husks.every, id).toBeCloseTo(lilith.every * TUNING.ladder.husks.every ** shell.place, 6);
      expect([husks.fly, husks.back], id).toEqual([lilith.fly, lilith.back]);
    }
  });
});

/** `state` after `seconds` of visible focus played. */
const played = (state: GameState, seconds: number): GameState => advance(state, seconds, 'focus');

/** The hive's cells of the front a husk may strike in `state` (never the Heart), nearest her heart first, then by key: with equal wax, the order her husks take them. */
const nearestHer = (state: GameState): string[] => {
  const heart = heartOf(LILITH);
  return hiveFront(state)
    .filter((k) => k !== HEART)
    .sort((a, b) => distance(LILITH, a, heart) - distance(LILITH, b, heart) || (a < b ? -1 : 1));
};

describe('her husks (spec 02, Push back, Husks)', () => {
  it('a new attempt’s first ground stands in three full walls with their scaffolds; the Heart has none', () => {
    const s = initialState(5, 'lilith');
    const beside = Object.keys(s.map.cells).filter((k) => k !== HEART && s.map.cells[k]!.side === 'hive');
    expect(beside.length).toBeGreaterThan(0);
    for (const k of beside) expect(s.walls[k]).toEqual({ wax: 300, scaffolds: 3 });
    expect(s.walls[HEART]).toBeUndefined();
    expect(s.husks).toEqual({ next: 240, flying: [], demons: {} });
  });

  it('sends the first after 240 s toward the cell nearest her heart (all hold as much wax), which it strikes 2 s a cell of the way later, emptying its outermost wall', () => {
    const s = initialState(5, 'lilith');
    const target = nearestHer(s)[0]!;
    const flight = 2 * distance(LILITH, heartOf(LILITH), target);
    const sent = played(s, 240);
    expect(sent.husks.flying).toEqual([{ target, left: flight - 1 }]);
    const before = played(s, 240 + flight - 2);
    expect(before.walls[target]).toEqual({ wax: 300, scaffolds: 3 });
    const struck = played(s, 240 + flight - 1);
    expect(struck.husks.flying).toEqual([]);
    expect(struck.walls[target]).toEqual({ wax: 200, scaffolds: 2 });
    expect(struck.map.cells[target]!.side).toBe('hive');
    // The next comes 240 s after the first, at alarm 0.
    expect(struck.husks.next).toBeCloseTo(240 - (flight - 1), 9);
  });

  it('takes a cell with less wax than it takes: hers again at half its full hold, its walls gone, half its levels kept, a cell lost', () => {
    const s0 = initialState(5, 'lilith');
    const target = nearestHer(s0)[0]!;
    // Its walls emptied by hand, and none kept, so none is raised again: the husk finds it bare.
    const s = { ...s0, walls: { ...s0.walls, [target]: { wax: 0, scaffolds: 0 } }, levels: { [target]: { level: 7, work: 40 } }, orders: { ...s0.orders, keep: 0 } };
    const flight = 2 * distance(LILITH, heartOf(LILITH), target);
    const lost = played(s, 240 + flight - 1);
    expect(lost.map.cells[target]!.side).toBe('shell');
    expect(lost.map.cells[target]!.hold.toNumber()).toBeCloseTo(fullShellHold(LILITH, target).toNumber() * 0.5, 6);
    expect(lost.walls[target]).toBeUndefined();
    // Half of 7, rounded down, and none of the work toward the next.
    expect(lost.levels[target]).toEqual({ level: 3, work: 0 });
    expect(lost.hive.cellsLost).toBe(1);
    expect(lost.hive.lost).toBe(lost.hive.played);
  });

  it('never strikes the Heart: with no other cell of the front, a husk dies', () => {
    const s0 = initialState(5, 'lilith');
    // Every cell beside the Heart hers again, set by hand: the Heart alone is the hive's.
    const cells = Object.fromEntries(Object.entries(s0.map.cells).map(([k, c]) => [k, k === HEART ? c : { ...c, side: 'shell' as const }]));
    const s = { ...s0, map: { ...s0.map, cells }, walls: {} };
    const later = played(s, 600);
    expect(later.map.cells[HEART]!.side).toBe('hive');
    expect(later.husks.flying).toEqual([]);
    expect(later.hive.cellsLost).toBe(0);
  });

  it('on Propylaia, none: no walls, no husk in ten hours, and every worker makes honey', () => {
    // Nothing scouted, so the hive stays on her after her fall.
    const s = unscouted(initialState(5));
    expect(s.walls).toEqual({});
    const later = played(s, 10 * 3600);
    expect(later.husks.flying).toEqual([]);
    expect(later.walls).toEqual({});
    expect(later.hive.cellsLost).toBe(0);
    expect(layingNow(later)).toEqual([]);
  });
});
