/** `?speed=30` in development builds (spec 02, Acceptance): the host plays time faster. */
import { describe, expect, it } from 'vitest';
import { speeded } from './speed';

describe('the development speed-up', () => {
  it('multiplies the time passed since the page opened by ?speed', () => {
    let wall = 1_000_000;
    const now = speeded(() => wall, '?speed=30');
    expect(now()).toBe(1_000_000);
    wall += 2_000;
    expect(now()).toBe(1_060_000);
  });

  it('leaves the clock alone without a usable ?speed', () => {
    for (const search of ['', '?speed=', '?speed=-2', '?speed=abc', '?other=3']) {
      let wall = 500;
      const now = speeded(() => wall, search);
      wall += 1_000;
      expect(now(), search).toBe(1_500);
    }
  });
});
