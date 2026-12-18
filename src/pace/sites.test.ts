import { describe, expect, it } from 'vitest';
import { shellOf, strikeOrder, type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { siteFor } from './sites';

/*
 * The plain player's judgment of where each kind goes (spec 04, Placement and
 * sites, The plain player): the build plan's old per-kind deployment rules,
 * moved out of the engine by ADR 0018 (#303).
 */

describe('where the plain player places a comb', () => {
  it('takes the richest free held cell', () => {
    const s = crafted({ '1,0': { yield: 4 }, '0,1': { yield: 8 }, '1,-1': { yield: 4 } });
    expect(siteFor(s, 'comb')).toBe('0,1');
    // Once a comb stands there, or is marked there, the next richest; ties by key.
    expect(siteFor({ ...s, buildings: { '0,1': 'comb' } }, 'comb')).toBe('1,-1');
    expect(siteFor({ ...s, sites: { '0,1': 'comb' } }, 'comb')).toBe('1,-1');
  });

  it('breaks ties toward the rally marker, then by key', () => {
    const s = crafted({ '1,0': { yield: 4 }, '1,-1': { yield: 4 } });
    expect(siteFor(s, 'comb')).toBe('1,-1');
    // From 2,1 along the ground: 1,0 is 2 cells, 1,-1 is 3.
    expect(siteFor(acted(s, { type: 'setRally', rally: '2,1', at: 0 }), 'comb')).toBe('1,0');
    // Plain ground when no deposit is free.
    expect(siteFor({ ...s, buildings: { '1,0': 'comb', '1,-1': 'comb' } }, 'comb')).toBe('0,1');
  });
});

describe('where the plain player places a fort', () => {
  // The hive holds the Heart's three cells on the map and 2,0: its front is 0,1, 1,-1, 1,0 and 2,0.
  const front = (): GameState => crafted({ '2,0': { side: 'hive', hold: D(100) } });

  it('takes a free hive front cell, ties toward the rally marker, then by key', () => {
    // No rule reads push back now (#340): with no fort standing, the four front cells tie.
    expect(siteFor(front(), 'fort')).toBe('0,1');
    // From 2,1 along the ground: 2,0 is 1 cell, the rest further.
    expect(siteFor(acted(front(), { type: 'setRally', rally: '2,1', at: 0 }), 'fort')).toBe('2,0');
    // A fort on 1,0 covers every front cell: the rest tie again.
    expect(siteFor({ ...front(), buildings: { '1,0': 'fort' } }, 'fort')).toBe('0,1');
  });

  it('prefers a cell no fort covers, ties toward the rally marker, then by key', () => {
    // A fort on 2,1 covers 2,0: the uncovered 0,1, 1,-1 and 1,0 tie.
    const s = { ...crafted({ '2,0': { side: 'hive', hold: D(100) }, '2,1': { side: 'hive', hold: D(100) } }), buildings: { '2,1': 'fort' as const } };
    expect(siteFor(s, 'fort')).toBe('0,1');
    expect(siteFor(acted(s, { type: 'setRally', rally: '2,-2', at: 0 }), 'fort')).toBe('1,-1');
  });

  it('never takes a cell off the front, or one a building stands or a site is marked on', () => {
    const s = { ...front(), buildings: { '2,0': 'comb' as const, '0,1': 'comb' as const, '1,-1': 'comb' as const }, sites: { '1,0': 'comb' as const } };
    expect(siteFor(s, 'fort')).toBeNull();
  });
});

describe('where the plain player places a spur', () => {
  // The hive holds 2,0 too, and 1,0 is a ×8 deposit (a comb's). The push wide: the strike's order starts with 1,1
  // and 2,-1, three edges each (1,1 by key), then the cells with fewer.
  const ground = (): GameState => crafted({ '2,0': { side: 'hive', hold: D(100) }, '1,0': { yield: 8 } }, 100);
  const first = (s: GameState): string => strikeOrder(shellOf(s), s.map.cells, { push: s.orders.push, rally: s.orders.rally })[0]!;

  it('takes the free held front cell beside the shell cell struck first', () => {
    expect(first(ground())).toBe('1,1');
    expect(siteFor(ground(), 'spur')).toBe('0,1');
  });

  it('stands apart from the cell comb’s rule chooses, and a fort goes elsewhere once it is taken', () => {
    expect(siteFor(ground(), 'comb')).toBe('1,0');
    // The fort's rule ties the front cells by key, so alone it would take 0,1 too; with the spur
    // marked there it takes the next, 1,-1.
    expect(siteFor(ground(), 'fort')).toBe('0,1');
    expect(siteFor({ ...ground(), sites: { '0,1': 'spur' } }, 'fort')).toBe('1,-1');
  });

  it('follows the rally marker on the strike', () => {
    // A marker at 2,-2 puts it first in the strike's order: beside it the hive holds only 1,-1.
    const s = acted(ground(), { type: 'setRally', rally: '2,-2', at: 0 });
    expect(first(s)).toBe('2,-2');
    expect(siteFor(s, 'spur')).toBe('1,-1');
  });

  it('a second spur goes beside the first-struck cell no spur faces yet', () => {
    // 0,1 faces 1,1 (and 0,2): the next in the strike's order, 2,-1, is faced from 1,-1 first by key.
    expect(siteFor({ ...ground(), buildings: { '0,1': 'spur' } }, 'spur')).toBe('1,-1');
  });
});

describe('where the plain player places a nectary', () => {
  /*
   * The new hive holds 0,0 (its heart), 1,-1, 1,0 and 0,1. Each ground below
   * hands it 2,-1 and 1,1 too: 2,-1 is beside 1,-1 and 1,0; 1,1 beside 1,0
   * and 0,1; 1,0 beside 1,-1 and 0,1.
   */
  const more = { '2,-1': { side: 'hive' as const }, '1,1': { side: 'hive' as const } };

  it('takes the free held cell beside the most held deposits, never a deposit', () => {
    // 1,0 is beside both deposits; 2,-1 and 1,1 beside one each.
    const s = crafted({ ...more, '1,-1': { yield: 4 }, '0,1': { yield: 4 } });
    expect(siteFor(s, 'nectary')).toBe('1,0');
    // With one there, the next best.
    expect(['2,-1', '1,1']).toContain(siteFor({ ...s, buildings: { '1,0': 'nectary' } }, 'nectary'));
  });

  it('ties go to the richest deposits beside it', () => {
    // 1,0 is a deposit itself. 2,-1 is beside 1,-1 (×4) and 1,0 (×4); 1,1 beside 1,0 (×4) and 0,1 (×8).
    const s = crafted({ ...more, '1,-1': { yield: 4 }, '1,0': { yield: 4 }, '0,1': { yield: 8 } });
    expect(siteFor(s, 'nectary')).toBe('1,1');
  });

  it('a deposit taken by the comb’s rule is never its site, and a cell beside no held deposit never is', () => {
    const s = crafted({ ...more, '0,1': { yield: 8 } });
    expect(siteFor(s, 'comb')).toBe('0,1');
    expect(['1,0', '1,1']).toContain(siteFor(s, 'nectary'));
    expect(siteFor(crafted(more), 'nectary')).toBeNull();
  });
});
