/** Pollen (spec 09, Pollen and abilities; #485): where it lies, what scouts bring, what a cell taken wins. */
import { describe, expect, it } from 'vitest';
import { advance, demonAt, depthOf, flowersNow, gatheringNow, hasPollen, heartOf, initialState, layOut, mapCells, pollenHere, reliquariesOf, returnReport, shellById, SHELLS, TUNING, workingNow, type GameState } from './engine';
import { acted, habited } from './cadence.test-helper';
import { alsoHeld, broodOf, raised, trained } from './ground.test-helper';
import { climbedTo, fallAndSwarm } from './climb.test-helper';
import { D } from './num';
import { gatheringOn, pollenOf, scoutsFor } from './pollen';

const SAMAEL = shellById('samael');
const { pollen: POLLEN, places, crowd } = TUNING;

/** A hive on Samael with the Dance floor at level 5 and `scouts` of 200 bees, holding what is beside its first pollen. */
const hive = (scouts: number): GameState => {
  const s = { ...initialState(5, 'samael'), habits: habited().habits, clock: 0 };
  return trained(raised(alsoHeld({ ...s, hive: { ...s.hive, ...broodOf(200) } }, '2,0', '1,1', '2,-1'), { 'dance floor': 5 }), { scouts });
};

const focus = (s: GameState, seconds: number): GameState => advance(acted(s, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 }), seconds, 'focus');

describe('pollen cells', () => {
  it('are met from Samael on, and never before', () => {
    expect(SHELLS.filter((s) => !hasPollen(s)).map((s) => s.id)).toEqual(['propylaia', 'lilith', 'gamaliel']);
    for (const id of ['propylaia', 'lilith', 'gamaliel'] as const) expect(pollenHere(initialState(5, id)).size).toBe(0);
  });

  it('are part of the ground, the same for the same seed, and never where something else of the shell’s stands', () => {
    for (const shell of [...SHELLS.filter(hasPollen), shellById('shell-14')])
      for (const seed of [0, 1, 2, 3]) {
        const map = layOut(seed, shell);
        const pollen = pollenOf(shell, map);
        const relics = reliquariesOf(shell, map);
        const share = pollen.size / mapCells(shell).length;
        expect(share, `${shell.id} ${seed}`).toBeGreaterThan(0.04);
        expect(share, `${shell.id} ${seed}`).toBeLessThan(0.22);
        for (const key of pollen.keys()) {
          expect(map.cells[key]!.yield, key).toBe(1);
          expect(demonAt(shell, map.cells, key), key).toBeNull();
          expect(relics, key).not.toContain(key);
          expect(key).not.toBe(heartOf(shell));
          expect(depthOf(shell, key), key).toBeGreaterThan(1);
        }
        expect([...pollenOf(shell, layOut(seed, shell))]).toEqual([...pollen]);
      }
  });

  it('hold more with depth, and twice as much off the road', () => {
    for (const [key, holds] of pollenOf(SAMAEL, layOut(1, SAMAEL))) {
      const plain = POLLEN.store * POLLEN.growth ** depthOf(SAMAEL, key);
      expect([1, POLLEN.off].some((x) => Math.abs(holds / plain - x) < 1e-9), key).toBe(true);
    }
  });
});

describe('scouts', () => {
  it('reach the pollen within two cells of the hive’s ground, and a third of it once the hive holds the cell (#716)', () => {
    const s = hive(0);
    const near = flowersNow(s);
    expect(near.length).toBeGreaterThan(0);
    const [first] = near;
    expect(flowersNow(alsoHeld(s, first!.key)).find((f) => f.key === first!.key)!.holds).toBeCloseTo(first!.holds / 3, 9);
    expect(near.map((f) => f.holds)).toEqual(near.map((f) => f.holds).sort((a, b) => b - a));
  });

  it('fill the richest cells first, three to a cell, and past every place crowd them all', () => {
    const flowers = [{ key: 'a', holds: 6 }, { key: 'b', holds: 4 }];
    expect(scoutsFor(flowers)).toBe(2 * places.scouts);
    expect(gatheringOn(flowers, 4, 0.5)).toEqual([{ key: 'a', holds: 6, scouts: 3, brings: 9 }, { key: 'b', holds: 4, scouts: 1, brings: 2 }]);
    const over = gatheringOn(flowers, 10, 0.5);
    expect(over.map((g) => g.scouts)).toEqual([5, 5]);
    expect(over[0]!.brings).toBeCloseTo((3 + 2 * crowd.does) * 0.5 * 6, 9);
    expect(gatheringOn([], 10, 0.5)).toEqual([]);
  });

  it('bring what the cells hold × what each scout works, a second, in a session and none in tending', () => {
    // A second played, so the demons the ground set by hand wakes are awake.
    const s = focus(hive(places.scouts), 1);
    const each = workingNow(s)['dance floor'].each;
    const second = gatheringNow(s).reduce((n, g) => n + g.scouts * g.holds * each, 0);
    expect(second).toBeGreaterThan(0);
    expect(advance(s, 1, 'focus').pollen.toNumber() - s.pollen.toNumber()).toBeCloseTo(second, 12);
    expect(advance(hive(places.scouts), 3600, 'tending').pollen.toNumber()).toBe(0);
  });

  it('are trained no further than the pollen in reach has places for', () => {
    const s = raised(hive(0), { 'dance floor': 30 });
    const on = focus(s, 60);
    expect(flowersNow(on)).toEqual(flowersNow(s));
    expect(on.hive.trained.scouts).toBe(scoutsFor(flowersNow(s)));
    expect(workingNow(s)['dance floor'].room).toBeGreaterThan(on.hive.trained.scouts);
  });
});

describe('a pollen cell taken', () => {
  /** The hive about to take its richest cell in reach, with no scouts. */
  const taking = (): { s: GameState; key: string; holds: number } => {
    const s = hive(0);
    const { key, holds } = flowersNow(s)[0]!;
    const beside = Object.keys(s.map.cells).filter((k) => s.map.cells[k]!.side === 'shell' && depthOf(SAMAEL, k) < depthOf(SAMAEL, key));
    const on = trained(raised(alsoHeld(s, ...beside), { armoury: 5 }), { soldiers: 30 });
    return { s: { ...on, map: { ...on.map, cells: { ...on.map.cells, [key]: { ...on.map.cells[key]!, hold: D(0.001) } } } }, key, holds };
  };

  it('wins what it holds at once, once, and a third of its flow goes on', () => {
    const { s, key, holds } = taking();
    const on = focus(s, 1);
    expect(on.map.cells[key]!.side).toBe('hive');
    expect(on.pollen.toNumber()).toBeCloseTo(holds, 9);
    expect(advance(on, 5, 'focus').pollen.toNumber()).toBeGreaterThanOrEqual(holds);
    expect(flowersNow(on).find((f) => f.key === key)!.holds).toBeCloseTo(holds / 3, 9);
  });

  it('is told in the return report', () => {
    const { s } = taking();
    const report = returnReport(acted(focus(s, 1), { type: 'endFocus', at: 1000 }));
    expect(report!.find((l) => l.kind === 'pollen')).toMatchObject({ name: 'Pollen', value: expect.stringMatching(/^\+\d/) });
  });
});

it('a swarm clears the pollen', () => {
  const s = { ...fallAndSwarm(climbedTo('gamaliel')), pollen: D(12) };
  expect(acted(s, { type: 'mark', shell: 'lilith', at: s.clock! }, { type: 'swarm', at: s.clock! }).pollen.toNumber()).toBe(0);
});
