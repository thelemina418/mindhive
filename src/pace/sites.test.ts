import { describe, expect, it } from 'vitest';
import type { GameState } from '../engine/engine';
import { D } from '../engine/num';
import { acted } from '../engine/cadence.test-helper';
import { crafted } from '../engine/ground.test-helper';
import { siteFor } from './sites';

/*
 * The plain player's judgment of where a building goes (spec 04, Placement and
 * sites, The plain player), every kind by one rule: moved out of the engine
 * by ADR 0018 (#303).
 */

describe('where the plain player places a building', () => {
  // The hive holds the Heart's three cells on the map and 2,0, further out; 1,0 is a ×4 deposit.
  const ground = (): GameState => crafted({ '2,0': { side: 'hive', hold: D(100), yield: 1 }, '1,0': { yield: 4 } });

  it('takes the warmest free plain cell, ties toward the beeline’s next cell, then by key', () => {
    // 0,1 and 1,-1 lie beside the Heart and tie by warmth; 2,0 is a cell further out.
    expect(siteFor(ground())).toBe('0,1');
    expect(siteFor({ ...ground(), buildings: { '0,1': 'nursery' } })).toBe('1,-1');
    // From 2,-2 along the ground, 1,-1 is the nearer of the two.
    expect(siteFor(acted(ground(), { type: 'setBeeline', beeline: ['2,-2'], at: 0 }))).toBe('1,-1');
  });

  it('takes colder plain ground before a deposit, and a deposit last', () => {
    expect(siteFor({ ...ground(), buildings: { '0,1': 'nursery' }, sites: { '1,-1': 'lodge' } })).toBe('2,0');
    expect(siteFor({ ...ground(), buildings: { '0,1': 'nursery', '2,0': 'armoury' }, sites: { '1,-1': 'lodge' } })).toBe('1,0');
  });

  it('never takes the shell’s ground, or a cell a building stands or a site is marked on', () => {
    const full = { ...ground(), buildings: { '0,1': 'nursery' as const, '1,-1': 'lodge' as const, '2,0': 'armoury' as const }, sites: { '1,0': 'chandlery' as const } };
    expect(siteFor(full)).toBeNull();
  });
});
