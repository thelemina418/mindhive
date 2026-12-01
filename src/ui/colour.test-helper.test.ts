import { describe, expect, it } from 'vitest';
import { deltaE, deltaE00 } from './colour.test-helper';

describe('the CIEDE2000 test helper', () => {
  // Sharma, Wu & Dalal (2005), table 1: pairs 1, 7, 17, 25 and 34.
  it.each([
    [[50, 2.6772, -79.7751], [50, 0, -82.7485], 2.0425],
    [[50, 0, 0], [50, -1, 2], 2.3669],
    [[50, 2.5, 0], [73, 25, -18], 27.1492],
    [[60.2574, -34.0099, 36.2677], [60.4626, -34.1751, 39.4387], 1.2644],
    [[22.7233, 20.0904, -46.694], [23.0331, 14.973, -42.5619], 2.0373],
  ] as [[number, number, number], [number, number, number], number][])('gives %j–%j as %f', (a, b, want) => {
    expect(deltaE00(a, b)).toBeCloseTo(want, 4);
  });

  it('reads #rrggbb through CIELAB: white and black stand 100 apart', () => {
    expect(deltaE('#ffffff', '#000000')).toBeCloseTo(100, 1);
  });
});
