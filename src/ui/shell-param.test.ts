/** `?shell=` in development builds (spec 06, The map): a new game on any shell, for `npm run measure`. */
import { describe, expect, it } from 'vitest';
import { shellParam, standing } from './shell-param';
import { bees, freeCell, HEART, initialState, posts } from '../engine/engine';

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

describe('the development armoury (for `npm run measure`)', () => {
  it('begins a new game with an armoury at level 1 where a first level stands, no planet time credited', () => {
    const fresh = initialState(5, 'ghagsheblah');
    const s = standing('?shell=ghagsheblah&standing=armoury', fresh);
    expect(s.planetTime).toEqual(fresh.planetTime);
    expect(s.buildings).toEqual({ ...fresh.buildings, armoury: { level: 1, cell: freeCell(fresh) } });
  });

  it('leaves the new game as it is without one named', () => {
    const fresh = initialState(5);
    for (const search of ['', '?standing=', '?standing=tower', '?speed=30']) expect(standing(search, fresh), search).toBe(fresh);
  });
});

describe('the development nurses (for `npm run measure -- --nurse`)', () => {
  it('begins a new game with an armoury, and a nursery at level 1 with two nurses, taken from the workers', () => {
    for (const [shell, total] of [['lilith', 36], ['ghagsheblah', 12]] as const) {
      const s = standing(`?shell=${shell}&standing=nurse`, initialState(5, shell));
      expect(s.buildings.armoury.level, shell).toBe(1);
      expect(bees(s), shell).toEqual({ total, workers: total - 2, builders: 0, soldiers: 0, nurses: 2, chandlers: 0, melissae: 0 });
      expect(posts(s)[s.buildings.nursery.cell!]?.nurses ?? posts(s)[HEART]!.nurses, shell).toBe(2);
    }
  });
});
