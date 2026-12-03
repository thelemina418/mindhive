import { describe, expect, it } from 'vitest';
import { hasSwarmed, spiritFormsIn, stoneMade } from './engine';
import { afterSaturn, FOUR, laid, THREE } from './spirit.test-helper';

describe('hasSwarmed', () => {
  it('is false before the first swarm and true from it on', () => {
    expect(hasSwarmed({ swarms: 0 })).toBe(false);
    expect(hasSwarmed({ swarms: 1 })).toBe(true);
    expect(hasSwarmed({ swarms: 4 })).toBe(true);
  });
});

describe('stoneMade', () => {
  it('is false with no count of Stones made, or none made', () => {
    expect(stoneMade({})).toBe(false);
    expect(stoneMade({ stonesMade: 0 })).toBe(false);
  });

  it('is true once a Stone is made', () => {
    expect(stoneMade({ stonesMade: 1 })).toBe(true);
    expect(stoneMade({ stonesMade: 3 })).toBe(true);
  });
});

describe('spiritFormsIn', () => {
  it('is true for a hive with a meeting the four elements reach', () => {
    expect(spiritFormsIn(laid(FOUR))).toBe(true);
  });

  it('is false for a hive whose would-be meeting misses an element, and for the opening hive', () => {
    expect(spiritFormsIn(laid(THREE))).toBe(false);
    expect(spiritFormsIn(afterSaturn())).toBe(false);
  });
});
