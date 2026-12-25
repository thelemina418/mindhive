import { describe, expect, it } from 'vitest';
import { advanceTo, bees, groundRoom, honeyRate, initialState, posts, warmth, warmthAt, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { army, trained } from './ground.test-helper';
import { D } from './num';

/** A new game on Propylaia (seed 5), its clock started at 0, holding `extra` cells of her court as well, and its cell levels as given, with 2 builders wanted and trained, and no soldiers, so the front stands still while they work. Their lodge stands on 0,1, at level 1: each does 1.08 a second. */
function court(extra: readonly string[] = [], levels: GameState['levels'] = {}): GameState {
  const s = acted(trained(advanceTo(initialState(5), 0), { builders: 2 }), { type: 'setWant', caste: 'builders', want: 2, at: 0 });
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

describe('builders build up the held cells (spec 02, The tended hive, Each step 2)', () => {
  /** What two builders of a lodge at level 1 do a second, its cell at level 0. */
  const PAIR = 2 * 1.08;

  it('take a cell to level 1 in 150 work, two to a cell, and the warmth at the front rises with it', () => {
    // Both builders on 0,1, under their lodge: the first of the court's three cells, all on the way to the front, by key.
    const seconds = Math.ceil(150 / PAIR);
    const s = session(court(), 0, seconds - 1);
    expect(level(s, '0,1')).toBe(0);
    expect(s.levels['0,1']!.work).toBeCloseTo((seconds - 1) * PAIR, 6);
    const built = session(s, seconds - 1, seconds);
    expect(level(built, '0,1')).toBe(1);
    expect(warmthAt(warmth(built), '0,1')).toBeCloseTo(0.85, 10);
    // The builders move on to the next lowest cell on the way.
    expect(posts(built)['1,-1']).toMatchObject({ builders: 2 });
  });

  it('take a cell on to levels 2 and 3 for 600 and 2,400 work, and never past 3', () => {
    // Two builders on 1,0 alone: every other held cell is at the top, so their lodge's cell strengthens them × 1.07³.
    const s = court([], { '0,1': { level: 3, work: 0 }, '1,-1': { level: 3, work: 0 }, '1,0': { level: 1, work: 0 } });
    const each = PAIR * 1.07 ** 3;
    const [second, third] = [Math.ceil(600 / each), Math.ceil(600 / each) + Math.ceil(2400 / each)];
    expect(level(session(s, 0, second - 1), '1,0')).toBe(1);
    const two = session(s, 0, second);
    expect(level(two, '1,0')).toBe(2);
    expect(level(session(two, second, third - 2), '1,0')).toBe(2);
    const top = session(two, second, third);
    expect(level(top, '1,0')).toBe(3);
    // With nothing left to build up, the builders wait at the Heart, which has no level.
    expect(posts(top)['0,0']).toMatchObject({ builders: 2 });
    expect(session(top, third, third + 100).levels).toEqual(top.levels);
    expect(top.levels['0,0']).toBeUndefined();
  });

  it('build up the cells on the way to the front before the others', () => {
    // The court with five more cells: 1,1 and 2,-2 are off the way, since each of her front cells is warmer through another. Four builders.
    const s = acted(trained(court(['2,-1', '2,0', '1,1', '0,2', '2,-2']), { builders: 4 }), { type: 'setWant', caste: 'builders', want: 4, at: 0 });
    expect(bees(s).builders).toBe(4);
    // The six cells on the way reach level 1, and level 2, still counted one lower, before either cell off it is begun.
    const t = session(s, 0, 900);
    for (const k of ['0,1', '1,-1', '1,0', '0,2', '2,-1', '2,0']) expect(level(t, k)).toBeGreaterThanOrEqual(1);
    expect(t.levels['1,1']).toBeUndefined();
    expect(t.levels['2,-2']).toBeUndefined();
    // Once the way stands at level 2, counted 1, the cells off it at level 0 come first; at level 1 they are even with the way, which goes first again.
    const later = session(t, 900, 1300);
    expect(level(later, '1,1')).toBe(1);
    expect(level(later, '2,-2')).toBe(1);
    expect(later.levels['0,1']!.work).toBeGreaterThan(0);
  });
});

describe('a level feeds its cell’s workers (spec 02, The tended hive, Levels and warmth)', () => {
  it('gives its cell room for one more worker, and each worker there half as much honey again', () => {
    const s = court();
    // Ten workers, no soldiers: four at the Heart, four on 1,-1, two on 1,0, at 0.1/s each; the lodge on 0,1 takes its cell.
    expect(groundRoom(s)).toBe(12);
    expect(honeyRate(s).toNumber()).toBeCloseTo(1, 10);
    const built = { ...s, levels: { '1,0': { level: 1, work: 0 } } };
    // 1,0 at level 1 is the richest now: five workers there at 0.15/s, four at the Heart, one on 1,-1.
    expect(groundRoom(built)).toBe(13);
    expect(posts(built)['1,0']).toMatchObject({ workers: 5 });
    expect(honeyRate(built).toNumber()).toBeCloseTo(1.25, 10);
  });
});

describe('ground taken (spec 02, The tended hive, Each step 4)', () => {
  it('is at level 0, or at the level it had if the hive held it before', () => {
    // 2,0 and 2,-1, two of her front cells, struck down to almost nothing; 28 soldiers fill every edge of the front. The hive held 2,0 before, at level 2.
    const c = court([], { '2,0': { level: 2, work: 30 } });
    const s = army({ ...c, hive: { ...c.hive, brood: 100 } }, 28);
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
  });
});
