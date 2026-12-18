/** `?shell=` in development builds (spec 06, The map): a new game on any shell, for `npm run measure`. */
import { describe, expect, it } from 'vitest';
import { shellParam, standing } from './shell-param';
import { bees, holdsNurses, initialState, kindsHeld, posts, HEART } from '../engine/engine';
import { siteFor } from '../pace/sites';

describe('the development shell', () => {
  it('names the shell a new game begins on', () => {
    expect(shellParam('?speed=30&shell=ghagsheblah')).toBe('ghagsheblah');
    expect(shellParam('?shell=samael')).toBe('samael');
    for (const shell of ['choronzon', 'satariel', 'ghagiel', 'thaumiel'] as const) expect(shellParam(`?shell=${shell}`)).toBe(shell);
  });

  it('begins on Propylaia without a shell of the ladder named', () => {
    for (const search of ['', '?shell=', '?shell=kether', '?speed=30']) expect(shellParam(search), search).toBe('propylaia');
  });
});

describe('the development spur (spec 07, for `npm run measure -- --spur`)', () => {
  it('begins a new game with ♂ at level 1 and a spur standing on its site', () => {
    const fresh = initialState(5, 'ghagsheblah');
    const s = standing('?shell=ghagsheblah&standing=spur', fresh);
    expect(kindsHeld(s)).toContain('spur');
    expect(Object.entries(s.buildings)).toEqual([[siteFor(fresh, 'spur'), 'spur']]);
    expect(s.hive.deployed.spur).toBe(1);
  });

  it('leaves the new game as it is without one named', () => {
    const fresh = initialState(5);
    for (const search of ['', '?standing=', '?standing=tower', '?speed=30']) expect(standing(search, fresh), search).toBe(fresh);
  });
});

describe('the development nectary (spec 07, for `npm run measure -- --nectary`)', () => {
  it('plays a new game forward to its first nectary site, with ♀ at level 2, and a nectary standing there between deposits', () => {
    // From seed 1, Gha'agsheblah's first site comes at about 58 minutes; since #308 seed 5's comes within no two hours.
    for (const shell of ['lilith', 'ghagsheblah'] as const) {
      const s = standing(`?shell=${shell}&standing=nectary`, initialState(1, shell));
      const [site, ...others] = Object.entries(s.buildings).filter(([, kind]) => kind === 'nectary');
      expect(kindsHeld(s), shell).toContain('nectary');
      expect(others, shell).toEqual([]);
      expect(s.map.cells[site![0]]!.yield, shell).toBe(1);
      expect(s.hive.deployed.nectary, shell).toBe(1);
    }
  });
});

describe('the development nurses (spec 07, for `npm run measure -- --nurse`)', () => {
  it('begins a new game with ♃ at level 3, a nurse share of 20% and a fifth of the first brood hatched as nurses, at the Heart', () => {
    for (const shell of ['lilith', 'ghagsheblah'] as const) {
      const fresh = initialState(5, shell);
      const s = standing(`?shell=${shell}&standing=nurse`, fresh);
      expect(holdsNurses(s), shell).toBe(true);
      expect(s.orders.nurses, shell).toBe(20);
      expect(bees(s), shell).toEqual({ ...bees(fresh), workers: bees(fresh).workers - 80, nurses: 80 });
      expect(posts(s)[HEART]!.nurses, shell).toBe(80);
    }
  });
});
