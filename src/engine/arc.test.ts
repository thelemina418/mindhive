import { describe, expect, it } from 'vitest';
import { arcOf, initialState, type GameState } from './engine';

const afterSwarms = (swarms: number): GameState => ({ ...initialState(), swarms });

describe('arcOf', () => {
  it('is Nigredo before the first swarm', () => {
    expect(arcOf(initialState())).toBe('Nigredo');
  });

  it('is Albedo once the hive has swarmed', () => {
    expect(arcOf(afterSwarms(1))).toBe('Albedo');
    expect(arcOf(afterSwarms(4))).toBe('Albedo');
  });
});
