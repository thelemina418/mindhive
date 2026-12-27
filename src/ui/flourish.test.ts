/** The map's flourishes (philosophy, Look: motion in three layers; #307): one short mark for each change on the map. */
import { describe, expect, it } from 'vitest';
import { HEART, heartOf, initialState, shellOf, type Cell, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { edgeTo, flourish, FLOURISH_MS } from './flourish';

/** A new game (seed 3) with the cells given set by hand. */
function game(cells: Record<string, Partial<Cell>> = {}, buildings: Partial<GameState['buildings']> = {}): GameState {
  const s = initialState(3);
  const all = { ...s.map.cells };
  for (const [k, c] of Object.entries(cells)) all[k] = { ...all[k]!, ...c };
  return { ...s, map: { ...s.map, cells: all }, buildings: { ...s.buildings, ...buildings } };
}

const kinds = (f: ReturnType<typeof flourish>) => f.running.map((x) => [x.key, x.kind]);

describe('flourishes (#307)', () => {
  it('draws none for what stood at the first frame, and none while nothing changes', () => {
    const first = flourish(null, game({}, { lodge: { level: 1 } }), 0);
    expect(first.running).toEqual([]);
    expect(flourish(first, game({}, { lodge: { level: 1 } }), 100).running).toEqual([]);
  });

  it('marks a cell taken by the hive across the edge it was taken from, and one the shell retakes', () => {
    const first = flourish(null, game(), 0);
    const taken = flourish(first, game({ '2,0': { side: 'hive', hold: D(100) } }), 50);
    expect(kinds(taken)).toEqual([['2,0', 'taken']]);
    // 2,0 is taken across from 1,0, the hive's beside it: its west edge.
    expect(taken.running[0]!.edge).toBe(edgeTo('2,0', '1,0'));
    expect(edgeTo('2,0', '1,0')).toBe(3);
    const retaken = flourish(taken, game(), 100);
    expect(kinds(retaken)).toEqual([
      ['2,0', 'taken'],
      ['2,0', 'retaken'],
    ]);
  });

  it('marks a comb raised a level, and none for one kept or cleared (spec 04, Combs)', () => {
    const first = flourish(null, { ...game(), combs: { '1,0': 1 } }, 0);
    expect(first.running).toEqual([]);
    const raised = flourish(first, { ...game(), combs: { '1,0': 2 } }, 10);
    expect(kinds(raised)).toEqual([['1,0', 'comb']]);
    expect(flourish(raised, { ...game(), combs: {} }, 20).running).toHaveLength(1);
  });

  it('marks a building raised a level at the Heart, each level', () => {
    const first = flourish(null, game(), 0);
    const raised = flourish(first, game({}, { nursery: { level: 1 } }), 10);
    expect(raised.running.map((f) => [f.key, f.kind, f.building])).toEqual([[HEART, 'raised', 'nursery']]);
    const both = flourish(raised, game({}, { nursery: { level: 2 }, heart: { level: 1 } }), 20);
    expect(both.running.map((f) => [f.key, f.kind, f.building])).toEqual([
      [HEART, 'raised', 'nursery'],
      [HEART, 'raised', 'heart'],
      [HEART, 'raised', 'nursery'],
    ]);
  });

  it('marks the shell’s heart falling', () => {
    const heart = heartOf(shellOf(initialState(3)));
    const first = flourish(null, game(), 0);
    expect(kinds(flourish(first, game({ [heart]: { side: 'hive', hold: D(100) } }), 10))).toEqual([
      [heart, 'taken'],
      [heart, 'heart'],
    ]);
  });

  it('lasts under 600 ms, then is gone', () => {
    expect(FLOURISH_MS).toBeLessThan(600);
    const first = flourish(null, game(), 0);
    const taken = flourish(first, game({ '2,0': { side: 'hive', hold: D(100) } }), 1000);
    expect(flourish(taken, game({ '2,0': { side: 'hive', hold: D(100) } }), 1000 + FLOURISH_MS - 1).running).toHaveLength(1);
    expect(flourish(taken, game({ '2,0': { side: 'hive', hold: D(100) } }), 1000 + FLOURISH_MS).running).toHaveLength(0);
  });
});
