/**
 * The seven planets (GLOSSARY.md, Habit; Planet level): each holds at most
 * one habit, and levels from credited focus on it. Pure.
 */

/** The seven classical planets. Symbols live in PLANET_SYMBOL. */
export type Planet = 'Saturn' | 'Jupiter' | 'Mars' | 'Sun' | 'Venus' | 'Mercury' | 'Moon';

/** The seven planets in Tree order, from ♄ at Binah down to ☽ at Yesod. */
export const PLANETS: readonly Planet[] = ['Saturn', 'Jupiter', 'Mars', 'Sun', 'Venus', 'Mercury', 'Moon'];

export const PLANET_SYMBOL: Record<Planet, string> = {
  Saturn: '♄',
  Jupiter: '♃',
  Mars: '♂',
  Sun: '☉',
  Venus: '♀',
  Mercury: '☿',
  Moon: '☽',
};

/** Whether `x` names one of the seven planets. */
export const isPlanet = (x: unknown): x is Planet => typeof x === 'string' && Object.hasOwn(PLANET_SYMBOL, x);
