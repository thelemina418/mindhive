import { describe, expect, it } from 'vitest';
import { type GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { siteFor } from './sites';

/*
 * The plain player's judgment of where each kind goes (spec 04, Placement and
 * sites, The plain player): the build plan's old per-kind deployment rules,
 * moved out of the engine by ADR 0018 (#303).
 */

describe('where the plain player places a nursery, a lodge or an armoury', () => {
  // The hive holds the Heart's three cells on the map and 2,0, further out; 1,0 is a ×4 deposit.
  const ground = (): GameState => crafted({ '2,0': { side: 'hive', hold: D(100), yield: 1 }, '1,0': { yield: 4 } });

  it('takes the warmest free plain cell, ties toward the beeline’s next cell, then by key', () => {
    for (const kind of ['nursery', 'lodge', 'armoury'] as const) {
      // 0,1 and 1,-1 lie beside the Heart and tie by warmth; 2,0 is a cell further out.
      expect(siteFor(ground(), kind), kind).toBe('0,1');
      expect(siteFor({ ...ground(), buildings: { '0,1': 'nursery' } }, kind), kind).toBe('1,-1');
      // From 2,-2 along the ground, 1,-1 is the nearer of the two.
      expect(siteFor(acted(ground(), { type: 'setBeeline', beeline: ['2,-2'], at: 0 }), kind), kind).toBe('1,-1');
    }
  });

  it('takes colder plain ground before a deposit, and a deposit last', () => {
    expect(siteFor({ ...ground(), buildings: { '0,1': 'nursery' }, sites: { '1,-1': 'lodge' } }, 'armoury')).toBe('2,0');
    expect(siteFor({ ...ground(), buildings: { '0,1': 'nursery', '2,0': 'armoury' }, sites: { '1,-1': 'lodge' } }, 'armoury')).toBe('1,0');
  });

  it('never takes the shell’s ground, or a cell a building stands or a site is marked on', () => {
    const full = { ...ground(), buildings: { '0,1': 'nursery' as const, '1,-1': 'lodge' as const, '2,0': 'armoury' as const }, sites: { '1,0': 'chandlery' as const } };
    expect(siteFor(full, 'nursery')).toBeNull();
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

  it('a deposit is never its site, and a cell beside no held deposit never is', () => {
    const s = crafted({ ...more, '0,1': { yield: 8 } });
    expect(['1,0', '1,1']).toContain(siteFor(s, 'nectary'));
    expect(siteFor(crafted(more), 'nectary')).toBeNull();
  });
});
