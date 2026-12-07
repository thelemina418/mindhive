/** `?shell=` in development builds (spec 06, The map): a new game on any shell, for `npm run measure`. */
import { describe, expect, it } from 'vitest';
import { shellParam, standing } from './shell-param';
import { initialState, kindsHeld, deploySite } from '../engine/engine';

describe('the development shell', () => {
  it('names the shell a new game begins on', () => {
    expect(shellParam('?speed=30&shell=ghagsheblah')).toBe('ghagsheblah');
    expect(shellParam('?shell=samael')).toBe('samael');
  });

  it('begins on Lilith without a shell of the ladder named', () => {
    for (const search of ['', '?shell=', '?shell=choronzon', '?speed=30']) expect(shellParam(search), search).toBe('lilith');
  });
});

describe('the development spur (spec 07, for `npm run measure -- --spur`)', () => {
  it('begins a new game with ♂ at level 1 and a spur standing on its site', () => {
    const fresh = initialState(5, 'ghagsheblah');
    const s = standing('?shell=ghagsheblah&standing=spur', fresh);
    expect(kindsHeld(s)).toContain('spur');
    expect(Object.entries(s.buildings)).toEqual([[deploySite(fresh, 'spur'), 'spur']]);
    expect(s.hive.deployed.spur).toBe(1);
  });

  it('leaves the new game as it is without one named', () => {
    const fresh = initialState(5);
    for (const search of ['', '?standing=', '?standing=tower', '?speed=30']) expect(standing(search, fresh), search).toBe(fresh);
  });
});
