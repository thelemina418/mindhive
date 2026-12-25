/**
 * Her raids (spec 09, Push back, Raids; Lilith as played, spec 02; #479):
 * how many husks come and when, the cells they strike, and what a husk does
 * to a cell with a wall and to one without.
 */
import { describe, expect, it } from 'vitest';
import { advance, alarm, byWax, demonsOf, depthOf, distance, frontWalls, fullShellHold, HEART, heartOf, hiveFront, huskTakes, initialState, layOut, neighbours, raidEvery, raidSize, shellById, startToHer, struckable, TUNING, waxPrice, type GameState } from './engine';
import { unmarked } from './ground.test-helper';
import { onFront } from './laying.test-helper';

const LILITH = shellById('lilith');
const RAIDS = LILITH.raids!;

describe('Lilith as played (spec 02, Lilith as played)', () => {
  it('holds 3,500 × 1.2 a cell of depth, her heart ×1.25, a Malphas ×1.5', () => {
    expect(fullShellHold(LILITH, '2,0').toNumber()).toBeCloseTo(3500 * 1.2 ** 2, 6);
    expect(fullShellHold(LILITH, heartOf(LILITH)).toNumber()).toBeCloseTo(3500 * 1.2 ** depthOf(LILITH, heartOf(LILITH)) * 1.25, 6);
    expect(fullShellHold(LILITH, '8,0').toNumber()).toBeCloseTo(3500 * 1.2 ** depthOf(LILITH, '8,0') * 1.5, 6);
  });

  it('stands her demons and fixes her deposits, as every played attempt met them', () => {
    expect(demonsOf(LILITH)).toEqual({ '6,0': 'buer', '8,0': 'malphas', '10,0': 'bael', '11,-1': 'buer' });
    for (const seed of [1, 5, 99]) {
      const cells = layOut(seed, LILITH).cells;
      const deposits = Object.fromEntries(Object.entries(cells).filter(([, c]) => c.yield > 1).map(([k, c]) => [k, c.yield]));
      expect(deposits).toEqual({ '3,-3': 4, '1,2': 4, '6,-1': 8, '4,3': 4, '10,-2': 4, '9,1': 8, '12,-1': 4 });
    }
  });

  it('sends raids, where Propylaia sends none (a value in her table)', () => {
    expect(RAIDS).toEqual({ every: 90, quicken: 1, more: 0.5, fly: 2, takes: 52, harder: 1.2, back: 0.5 });
    expect(shellById('propylaia').raids).toBeNull();
  });

  it('starts an attempt with 36 bees and the honey for four first levels, as Propylaia', () => {
    const s = initialState(5, 'lilith');
    expect(s.hive.brood).toBe(36);
    expect(s.honey.toNumber()).toBe(540);
  });
});

describe('what her alarm sets (spec 09, Push back)', () => {
  it('on Lilith a step brings two husks more, a husk that takes more wax, and dearer wax, her raids as often', () => {
    expect([0, 1, 2, 3, 4, 15].map((a) => raidSize(RAIDS, a))).toEqual([1, 3, 5, 7, 9, 31]);
    expect([0, 15].map((a) => raidEvery(RAIDS, a))).toEqual([90, 90]);
    expect([0, 1, 5, 10, 15].map((a) => huskTakes(RAIDS, a))).toEqual([52, 62, 129, 322, 801]);
    expect(waxPrice(0)).toBe(1.5);
    expect(waxPrice(10)).toBeCloseTo(1.5 * 1.12 ** 10, 9);
  });

  it('past Gamaliel, whose raids are her own, is derived from `TUNING.raids` on Lilith’s ground: at her heart her raids are as large, and a husk takes as much more, as those at Lilith’s, and they come `ladder.raids.every` slower a place (#352)', () => {
    const reach = startToHer(LILITH);
    const RAIDS = TUNING.raids;
    // A step brings those raids sooner, and every second one husk more.
    expect([0, 1, 2, 3, 4, 15].map((a) => raidSize(RAIDS, a))).toEqual([1, 1, 2, 2, 3, 8]);
    expect(raidEvery(RAIDS, 15)).toBeCloseTo(360 * 0.92 ** 15, 9);
    for (const id of ['samael', 'choronzon', 'thaumiel', 'shell-12'] as const) {
      const shell = shellById(id);
      const raids = shell.raids!;
      const hers = startToHer(shell);
      expect(raidEvery(raids, hers) / TUNING.ladder.raids.every ** shell.place, id).toBeCloseTo(raidEvery(RAIDS, reach), 6);
      expect(raidSize(raids, hers), id).toBe(raidSize(RAIDS, reach));
      expect(huskTakes(raids, hers) / raids.takes, id).toBeCloseTo(RAIDS.harder ** reach, 1);
      expect(raids.takes, id).toBeCloseTo(RAIDS.takes * TUNING.ladder.raids.takes ** shell.place, 6);
      expect([raids.fly, raids.back], id).toEqual([RAIDS.fly, RAIDS.back]);
    }
  });
});

/** `state` after `seconds` of visible focus played. */
const played = (state: GameState, seconds: number): GameState => advance(state, seconds, 'focus');
/** The seconds a husk flies from her heart to `key`. */
const flight = (key: string): number => Math.round(RAIDS.fly * distance(LILITH, heartOf(LILITH), key));
/** `state` with her next raid due in `next` seconds. */
const due = (state: GameState, next: number): GameState => ({ ...state, husks: { ...state.husks, next } });
/** `state` with `walls` whole walls on every cell a husk may strike. */
const walled = (state: GameState, walls: number): GameState => ({ ...state, wax: Object.fromEntries(struckable(LILITH, state.map.cells).map((k) => [k, walls * huskTakes(RAIDS, alarm(state))])) });

describe('her raids (spec 09, Push back, Raids)', () => {
  it('never strike the Heart or a cell beside it: a new attempt’s ground is struck by none, however long it stands', () => {
    const s = initialState(5, 'lilith');
    expect(struckable(LILITH, s.map.cells)).toEqual([]);
    expect(s.wax).toEqual({});
    const later = played(s, 3600);
    expect(later.hive.cellsLost).toBe(0);
    expect(later.hive.tally.raids).toBe(0);
    // Set by hand: the hive's front is the cells beside the Heart again.
    expect(hiveFront(s).every((k) => k === HEART || neighbours(LILITH, HEART).includes(k))).toBe(true);
  });

  it('sends as many husks as her alarm makes, each at a different cell, the least wax first and then the nearest her heart', () => {
    const s = due(walled(onFront(), 3), 1);
    const a = alarm(s);
    expect(a).toBeGreaterThanOrEqual(2);
    const front = struckable(LILITH, s.map.cells);
    const [bare] = [...front].sort((p, q) => distance(LILITH, q, heartOf(LILITH)) - distance(LILITH, p, heartOf(LILITH)));
    const least = { ...s, wax: { ...s.wax, [bare!]: 0 } };
    const order = byWax(LILITH, least.map.cells, least.wax);
    expect(order[0]).toBe(bare);
    const sent = played(least, 1);
    expect(sent.husks.flying.map((h) => h.target)).toEqual(order.slice(0, raidSize(RAIDS, a)));
    expect(new Set(sent.husks.flying.map((h) => h.target)).size).toBe(raidSize(RAIDS, a));
    // The map reads the same cells before it leaves.
    expect(frontWalls(least).filter((w) => w.next).map((w) => w.key)).toEqual(order.slice(0, raidSize(RAIDS, a)));
    expect(sent.husks.next).toBeCloseTo(raidEvery(RAIDS, a), 9);
    expect(sent.hive.tally.raids).toBe(1);
  });

  it('a husk that finds a wall takes it and dies: the cell keeps the rest of its wax', () => {
    const s = due(walled(onFront(), 2), 1);
    const takes = huskTakes(RAIDS, alarm(s));
    const [target] = byWax(LILITH, s.map.cells, s.wax);
    const later = played(s, flight(target!));
    expect(later.map.cells[target!]!.side).toBe('hive');
    expect(later.wax[target!]).toBeCloseTo(takes, 6);
    expect(later.hive.tally.husksDied).toBeGreaterThanOrEqual(1);
    expect(later.hive.cellsLost).toBe(0);
  });

  it('a husk that finds none takes the cell: hers at half its full hold, its wax gone, and half its levels lost', () => {
    const s0 = due(onFront(), 1);
    const [target] = byWax(LILITH, s0.map.cells, s0.wax);
    const s = { ...s0, wax: { [target!]: huskTakes(RAIDS, alarm(s0)) - 1 }, levels: { [target!]: { level: 7, work: 40 } } };
    const order = byWax(LILITH, s.map.cells, s.wax);
    // Struck last of the raid's, so enough of the front is bare for it to be among them only when the raid is that large.
    const only = { ...s, wax: { ...Object.fromEntries(order.map((k) => [k, 1e6])), [target!]: s.wax[target!]! } };
    const lost = played(only, flight(target!));
    expect(lost.map.cells[target!]!.side).toBe('shell');
    expect(lost.map.cells[target!]!.hold.toNumber()).toBeCloseTo(fullShellHold(LILITH, target!).toNumber() * 0.5, 6);
    expect(lost.wax[target!]).toBeUndefined();
    expect(lost.levels[target!]).toEqual({ level: 3, work: 0 });
    expect(lost.hive.cellsLost).toBe(1);
    expect(lost.hive.lost).toBe(lost.hive.played);
    expect(lost.hive.tally.lostTo).toEqual({ [target!]: 1 });
  });

  it('a husk whose cell is hers again when it arrives strikes nothing', () => {
    const s = due(onFront(), 1);
    const sent = played(s, 1);
    const { target, left } = sent.husks.flying[0]!;
    const gone = { ...sent, map: { ...sent.map, cells: { ...sent.map.cells, [target]: { ...sent.map.cells[target]!, side: 'shell' as const } } }, husks: { ...sent.husks, flying: [sent.husks.flying[0]!] } };
    const later = played(gone, left);
    expect(later.husks.flying).toEqual([]);
    expect(later.hive.tally.husksCame).toBe(0);
    expect(later.hive.cellsLost).toBe(0);
  });

  it('stop once her heart has fallen', () => {
    const s = due(unmarked(onFront()), 1);
    const heart = heartOf(LILITH);
    const fallen = { ...s, map: { ...s.map, cells: { ...s.map.cells, [heart]: { ...s.map.cells[heart]!, side: 'hive' as const } } } };
    expect(played(fallen, 600).husks.flying).toEqual([]);
    expect(frontWalls(fallen)).toEqual([]);
  });

  it('on Propylaia, none: no raid in ten hours, and no wax', () => {
    // Nothing marked, so the hive stays on her after her fall.
    const later = played(unmarked(initialState(5)), 10 * 3600);
    expect(later.husks.flying).toEqual([]);
    expect(later.wax).toEqual({});
    expect(later.hive.cellsLost).toBe(0);
    expect(later.hive.tally.raids).toBe(0);
  });
});
