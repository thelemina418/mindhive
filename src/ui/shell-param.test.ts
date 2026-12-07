/** `?shell=` in development builds (spec 06, The map): a new game on any shell, for `npm run measure`. */
import { describe, expect, it } from 'vitest';
import { shellParam } from './shell-param';

describe('the development shell', () => {
  it('names the shell a new game begins on', () => {
    expect(shellParam('?speed=30&shell=ghagsheblah')).toBe('ghagsheblah');
    expect(shellParam('?shell=samael')).toBe('samael');
  });

  it('begins on Lilith without a shell of the ladder named', () => {
    for (const search of ['', '?shell=', '?shell=choronzon', '?speed=30']) expect(shellParam(search), search).toBe('lilith');
  });
});
