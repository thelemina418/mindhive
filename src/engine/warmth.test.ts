import { describe, expect, it } from 'vitest';
import { advanceTo, bees, honeyRate, initialState, permits, posts, room, warmth, warmthAt, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { D } from './num';

/** A new game on Propylaia (seed 5), its clock started at 0, holding `extra` cells of her court as well, and its cell levels as given, with the soldiers' share at 0 so the front stands still while the builders work. */
function court(extra: readonly string[] = [], levels: GameState['levels'] = {}): GameState {
  const s = acted(advanceTo(initialState(5), 0), { type: 'setCastes', soldiers: 0, at: 0 });
  const cells = { ...s.map.cells };
  for (const k of extra) cells[k] = { ...cells[k]!, side: 'hive', hold: D(100) };
  return { ...s, map: { ...s.map, cells }, levels };
}

/** `state` played through an untimed focus session from `from` to `to` seconds, ended, and its report closed. */
function session(state: GameState, from: number, to: number): GameState {
  const ended = acted(advanceTo(acted(state, { type: 'beginFocus', habit: null, minutes: null, at: from * 1000 }), to * 1000), { type: 'endFocus', at: to * 1000 });
  return ended.report ? acted(ended, { type: 'dismiss', at: to * 1000 }) : ended;
}

const level = (s: GameState, key: string): number => s.levels[key]?.level ?? 0;

describe('warmth (spec 02, The tended hive, Levels and warmth)', () => {
  it('is 1 at the Heart and ×0.7 across each held cell at level 0 on the way out', () => {
    const w = warmth(court(['2,0']));
    expect(warmthAt(w, '0,0')).toBe(1);
    expect(warmthAt(w, '1,0')).toBeCloseTo(0.7, 10);
    expect(warmthAt(w, '2,0')).toBeCloseTo(0.49, 10);
  });

  it('is lost less across a built-up cell: ×0.85, ×0.93 and ×0.97 at levels 1 to 3, the best way through held ground winning', () => {
    const w = warmth(court(['2,-1', '2,0'], { '1,0': { level: 3, work: 0 }, '1,-1': { level: 1, work: 0 } }));
    expect(warmthAt(w, '1,0')).toBeCloseTo(0.97, 10);
    // 2,-1 is reached through 1,0 (0.97 × 0.7) rather than through 1,-1 (0.85 × 0.7).
    expect(warmthAt(w, '2,-1')).toBeCloseTo(0.679, 10);
    expect(warmthAt(w, '1,-1')).toBeCloseTo(0.85, 10);
  });
});

describe('builders build up the held cells (spec 02, The tended hive, Each step 3)', () => {
  it('take a cell to level 1 in 150 builder-seconds, two to a cell, and the warmth at the front rises with it', () => {
    // Both builders on 0,1: the first of the court's three cells, all on the way to the front, by key.
    const s = session(court(), 0, 74);
    expect(level(s, '0,1')).toBe(0);
    expect(s.levels['0,1']!.work).toBe(148);
    const built = session(s, 74, 75);
    expect(level(built, '0,1')).toBe(1);
    expect(warmthAt(warmth(built), '0,1')).toBeCloseTo(0.85, 10);
    // The builders move on to the next lowest cell on the way.
    expect(posts(built)['1,-1']).toMatchObject({ builders: 2 });
  });

  it('take a cell on to levels 2 and 3 for 600 and 2,400 builder-seconds, and never past 3', () => {
    // Two builders on 1,0 alone: every other held cell is at the top.
    const s = court([], { '0,1': { level: 3, work: 0 }, '1,-1': { level: 3, work: 0 }, '1,0': { level: 1, work: 0 } });
    expect(level(session(s, 0, 299), '1,0')).toBe(1);
    const two = session(s, 0, 300);
    expect(level(two, '1,0')).toBe(2);
    expect(level(session(two, 300, 1499), '1,0')).toBe(2);
    const top = session(two, 300, 1500);
    expect(level(top, '1,0')).toBe(3);
    // With nothing left to build up, the builders (four by now: two more hatched) wait at the Heart, which has no level.
    expect(posts(top)['0,0']).toMatchObject({ builders: 4 });
    expect(session(top, 1500, 1600).levels).toEqual(top.levels);
    expect(top.levels['0,0']).toBeUndefined();
  });

  it('build up the cells on the way to the front before the others', () => {
    // The court with five more cells: 1,1 and 2,-2 are off the way, since each of her front cells is warmer through another. Four builders.
    const s = acted(court(['2,-1', '2,0', '1,1', '0,2', '2,-2']), { type: 'moveBees', caste: 'builders', bees: 2, at: 0 });
    expect(bees(s).builders).toBe(4);
    // The six cells on the way reach level 1 in 225 s, and level 2, still counted one lower, before either cell off it is begun.
    const t = session(s, 0, 1100);
    for (const k of ['0,1', '1,-1', '1,0', '0,2', '2,-1', '2,0']) expect(level(t, k)).toBeGreaterThanOrEqual(1);
    expect(t.levels['1,1']).toBeUndefined();
    expect(t.levels['2,-2']).toBeUndefined();
    // Once the way stands at level 2, counted 1, the cells off it at level 0 come first; at level 1 they are even with the way, which goes first again.
    const later = session(t, 1100, 1300);
    expect(level(later, '1,1')).toBe(1);
    expect(level(later, '2,-2')).toBe(1);
    expect(later.levels['0,1']!.work).toBeGreaterThan(0);
  });
});

describe('a level feeds its cell’s workers (spec 02, The tended hive, Levels and warmth)', () => {
  it('gives its cell room for one more worker, and each worker there half as much honey again', () => {
    const s = court();
    // Ten workers, no soldiers: four at the Heart, four on 0,1, two on 1,-1, at 0.1/s each.
    expect(room(s).workers).toBe(16);
    expect(honeyRate(s).toNumber()).toBeCloseTo(1, 10);
    const built = session(s, 0, 75);
    // 0,1 at level 1 is the richest now: five workers there at 0.15/s, four at the Heart, one on 1,-1.
    expect(room(built).workers).toBe(17);
    expect(posts(built)['0,1']).toMatchObject({ workers: 5 });
    expect(honeyRate(built).toNumber()).toBeCloseTo(1.25, 10);
  });
});

describe('ground taken (spec 02, The tended hive, Each step 5)', () => {
  it('is at level 0, or at the level it had if the hive held it before', () => {
    // 2,0 and 2,-1, two of her front cells, struck down to almost nothing; 100 bees at 40% fill every edge of the front. The hive held 2,0 before, at level 2.
    const c = acted(court([], { '2,0': { level: 2, work: 30 } }), { type: 'setCastes', soldiers: 40, at: 0 });
    const s = { ...c, hive: { ...c.hive, brood: 100 } };
    const cells = { ...s.map.cells, '2,0': { ...s.map.cells['2,0']!, hold: D(0.001) }, '2,-1': { ...s.map.cells['2,-1']!, hold: D(0.002) } };
    const taken = session({ ...s, map: { ...s.map, cells } }, 0, 1);
    expect(taken.map.cells['2,0']!.side).toBe('hive');
    expect(taken.map.cells['2,-1']!.side).toBe('hive');
    expect(taken.levels['2,0']).toEqual({ level: 2, work: 30 });
    expect(level(taken, '2,-1')).toBe(0);
    expect(warmthAt(warmth(taken), '2,0')).toBeCloseTo(0.7 * 0.93, 10);
  });
});

describe('Propylaia never pushes back (spec 02, The tended hive, Push back; #344)', () => {
  it('never takes a held cell back, deep in her or at her door: she sends no husks, and the hive keeps no walls', () => {
    const s = session(court(['2,-1', '2,0', '1,1', '0,2', '2,-2']), 0, 3600);
    expect(s.ladder.shell).toBe('propylaia');
    expect(s.hive.cellsLost).toBe(0);
    for (const k of ['2,-1', '2,0', '1,1', '0,2', '2,-2']) expect(s.map.cells[k]!.side).toBe('hive');
    expect(s.walls).toEqual({});
    expect(s.husks.flying).toEqual([]);
    expect(permits(s, { type: 'setOnlyUsable', onlyUsable: false })).toBe(true);
  });
});
