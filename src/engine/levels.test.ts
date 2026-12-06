import { describe, expect, it } from 'vitest';
import { levelProgress, levelThreshold, planetLevel } from './engine';

describe('planet levels', () => {
  it('follow the built tables, ☉ by its own', () => {
    expect([1, 2, 7].map((n) => levelThreshold(n, 'Moon'))).toEqual([0.5, 1.5, 17]);
    expect([1, 2, 14].map((n) => levelThreshold(n, 'Sun'))).toEqual([0.5, 2, 250]);
  });

  it('beyond the table, each gap is one hour longer than the last', () => {
    expect([8, 9, 10].map((n) => levelThreshold(n, 'Mars'))).toEqual([23, 30, 38]);
    expect([15, 16].map((n) => levelThreshold(n, 'Sun'))).toEqual([311, 373]);
  });

  it('are reached at their threshold, not before', () => {
    expect(planetLevel(1799, 'Moon')).toBe(0);
    expect(planetLevel(1800, 'Moon')).toBe(1);
    expect(planetLevel(5 * 3600, 'Sun')).toBe(2);
    expect(planetLevel(5.5 * 3600, 'Sun')).toBe(3);
  });

  it('show the share of the way to the next', () => {
    expect(levelProgress({ planetTime: {} }, 'Venus')).toEqual({ planet: 'Venus', level: 0, hours: 0, next: 0.5, share: 0 });
    expect(levelProgress({ planetTime: { Venus: 3600 } }, 'Venus')).toEqual({ planet: 'Venus', level: 1, hours: 1, next: 1.5, share: 0.5 });
  });
});
