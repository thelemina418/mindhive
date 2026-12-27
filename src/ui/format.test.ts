import { describe, expect, it } from 'vitest';
import { fallSpan, fallTimer } from './format';

describe('the time left in a falling cell, as the map writes it', () => {
  it('is one count of seconds under 100 minutes (#552)', () => {
    expect(fallTimer(54)).toBe('54');
    expect(fallTimer(12 * 60 + 39.2)).toBe('760');
    expect(fallTimer(99 * 60 + 59)).toBe('5999');
  });

  it('is whole hours from 100 minutes, so a slow fall keeps to its place in the cell', () => {
    expect(fallTimer(99 * 60 + 59.5)).toBe('2h');
    expect(fallTimer(731 * 60 + 34)).toBe('12h');
    expect(fallTimer(40 * 3600)).toBe('40h');
  });

  it('says its unit in a line of words', () => {
    expect([fallSpan(760), fallSpan(40 * 3600)]).toEqual(['760 s', '40h']);
  });
});
