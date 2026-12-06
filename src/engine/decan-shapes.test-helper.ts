/** Fixtures for the decans' shapes on the hive: a radius-4 hive laid by hand, and what lit decans do to its honey. */
import { type CellState, cellsWithin, hiveRates, initialState, keyOf, type Content, type GameState, type Hex, type Hive, type Planet } from './engine';

export const SOL: Content = { kind: 'glyph', planet: 'Sun', variety: 'Sol' };
export const HERMES: Content = { kind: 'glyph', planet: 'Mercury', variety: 'Hermes' };
export const LUNA: Content = { kind: 'glyph', planet: 'Moon', variety: 'Luna' };

export const at = (q: number, r: number): Hex => ({ q, r });

/** The six cells around (2,0), Sol's route from (4,0) passing through (3,0) and (1,0). */
export const RING = [at(3, 0), at(3, -1), at(2, -1), at(1, 0), at(1, 1), at(2, 1)];

/** A radius-4 hive, every cell open, so nothing drains, holding `glyphs`, set into the contents directly. */
export function hiveOf(glyphs: readonly [Hex, Content][]): Hive {
  const { hive } = initialState();
  const cells = Object.fromEntries(cellsWithin(4).map((c): [string, CellState] => [keyOf(c), keyOf(c) === '0,0' ? { kind: 'heart' } : { kind: 'open' }]));
  return { ...hive, maxRadius: 4, cells, contents: Object.fromEntries(glyphs.map(([c, g]) => [keyOf(c), g])) };
}

const ALBEDO: readonly Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter'];

/** A game holding `hive` after a swarm, in Citrinitas (♄ unsealed, decans light) or in Albedo (they don't). */
export const inArc = (hive: Hive, arc: 'Albedo' | 'Citrinitas'): GameState => ({
  ...initialState(),
  hive,
  swarms: 1,
  unsealed: arc === 'Citrinitas' ? [...ALBEDO, 'Saturn'] : ALBEDO,
});

/** Honey/s on `hive` in Citrinitas, where its decans light, over honey/s in Albedo, where none does. */
export const factor = (hive: Hive): number => hiveRates(inArc(hive, 'Citrinitas')).honey.toNumber() / hiveRates(inArc(hive, 'Albedo')).honey.toNumber();
