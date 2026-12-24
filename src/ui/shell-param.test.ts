/** `?shell=` in development builds (spec 06, The map): a new game on any shell, for `npm run measure`. */
import { describe, expect, it } from 'vitest';
import { shellParam, standing } from './shell-param';
import { bees, initialState, posts, HEART } from '../engine/engine';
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

describe('the development armoury (spec 04, for `npm run measure -- --armoury`)', () => {
  it('begins a new game with an armoury standing on its site, no planet time credited', () => {
    const fresh = initialState(5, 'ghagsheblah');
    const s = standing('?shell=ghagsheblah&standing=armoury', fresh);
    expect(s.planetTime).toEqual(fresh.planetTime);
    expect(Object.entries(s.buildings)).toEqual([[siteFor(fresh), 'armoury']]);
    expect(s.hive.deployed.armoury).toBe(1);
  });

  it('leaves the new game as it is without one named', () => {
    const fresh = initialState(5);
    for (const search of ['', '?standing=', '?standing=tower', '?speed=30']) expect(standing(search, fresh), search).toBe(fresh);
  });
});

describe('the development nurses (spec 07, for `npm run measure -- --nurse`)', () => {
  it('begins a new game with a fifth of the first brood kept as nurses, at the Heart', () => {
    for (const shell of ['lilith', 'ghagsheblah'] as const) {
      const fresh = initialState(5, shell);
      const s = standing(`?shell=${shell}&standing=nurse`, fresh);
      // 12 bees: floor(12 × 20%) = 2 nurses. The pool of workers and soldiers is 12 − 2 builders − 2 nurses = 8,
      // round(40% × 8) = 3 soldiers, 5 workers (a new game's 10 split 4 soldiers, 6 workers).
      expect(s.hive.nurses, shell).toBe(2);
      expect(bees(s), shell).toEqual({ total: 12, workers: 5, builders: 2, soldiers: 3, nurses: 2 });
      expect(posts(s)[HEART]!.nurses, shell).toBe(2);
    }
  });
});
