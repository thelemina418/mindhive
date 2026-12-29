/**
 * The seven planets (GLOSSARY.md, Focus Pillar; Planet level): every focus
 * session is given to one, and each levels from credited focus under it. Pure.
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
