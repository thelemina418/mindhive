import { describe, expect, it } from 'vitest';
import { arcOf, arcRules, initialState, type GameState, type Planet } from './engine';

const afterSwarms = (swarms: number, unsealed: Planet[] = []): GameState => ({ ...initialState(), swarms, unsealed });

describe('arcOf', () => {
  it('is Nigredo before the first swarm', () => {
    expect(arcOf(initialState())).toBe('Nigredo');
  });

  it('is Albedo once the hive has swarmed', () => {
    expect(arcOf(afterSwarms(1))).toBe('Albedo');
    expect(arcOf(afterSwarms(4))).toBe('Albedo');
  });

  it('is Albedo while ♄ is sealed, and Citrinitas once ♄ is unsealed', () => {
    expect(arcOf(afterSwarms(4, ['Mercury', 'Venus', 'Mars', 'Jupiter']))).toBe('Albedo');
    expect(arcOf(afterSwarms(4, ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn']))).toBe('Citrinitas');
  });
});

describe('arcRules', () => {
  it('gives Citrinitas radius 4, automated targeting and zodiac auto-buy', () => {
    expect(arcRules('Citrinitas')).toMatchObject({ radius: 4, automatedTargeting: true, autoBuy: true });
  });

  it('grants auto-buy only in Citrinitas', () => {
    expect(arcRules('Nigredo').autoBuy).toBe(false);
    expect(arcRules('Albedo').autoBuy).toBe(false);
  });
});
