import { describe, expect, it } from 'vitest';
import { fallSpan, fallTimer } from './format';

describe('the time left in a falling cell, as the map writes it', () => {
  it('is a count of seconds under 1000', () => {
    expect([54, 12 * 60 + 39.2, 998.4].map(fallTimer)).toEqual(['54', '760', '999']);
  });

  it('is minutes, then hours, on a slow fall, never more than three characters (#558)', () => {
    expect([999.5, 2000, 40 * 60, 59 * 60].map(fallTimer)).toEqual(['17m', '34m', '40m', '59m']);
    expect([59 * 60 + 1, 3600, 100 * 60, 731 * 60 + 34, 40 * 3600].map(fallTimer)).toEqual(['1h', '1h', '2h', '12h', '40h']);
  });

  it('says its unit in a line of words', () => {
    expect([760, 2400, 40 * 3600].map(fallSpan)).toEqual(['760 s', '40m', '40h']);
  });
});
