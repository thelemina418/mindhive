import { describe, expect, it } from 'vitest';
import { fallTimer, timer } from './format';

describe('the time left in a falling cell, as the map writes it', () => {
  it('is the clock under 100 minutes', () => {
    expect(fallTimer(54)).toBe('0:54');
    expect(fallTimer(36 * 60 + 33)).toBe(timer(36 * 60 + 33));
    expect(fallTimer(99 * 60 + 59)).toBe('99:59');
  });

  it('is whole hours from 100 minutes, so a slow fall keeps to its place in the cell', () => {
    expect(fallTimer(99 * 60 + 59.5)).toBe('2h');
    expect(fallTimer(731 * 60 + 34)).toBe('12h');
    expect(fallTimer(40 * 3600)).toBe('40h');
  });
});
