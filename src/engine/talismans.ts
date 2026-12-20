/**
 * Talismans (spec 07, Talismans; ADR 0029): each planet's level grants
 * talisman points, spent on its own talismans, which the player places on
 * held cells in tending. A talisman acts on its cell and the cells beside
 * it, and the cheap ones stack. It is moved freely in tending, and goes back
 * to its planet when a husk takes its cell (`play`) and at the swarm
 * (`attempt`). Points are derived from planet time, never stored. Only the
 * 1-point talismans are built (#445). Pure.
 */
import { ownFactor } from './blessings';
import { levelOf } from './levels';
import { neighbours } from './map';
import { PLANETS, type Planet } from './planets';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import type { GameState, Talisman } from './state';

/** The talisman points a planet at `level` grants: `talismans.first` gives the first, then one each `talismans.every` levels (2, 5, 8, 11…). */
export const pointsAt = (level: number): number => (level < TUNING.talismans.first ? 0 : 1 + Math.floor((level - TUNING.talismans.first) / TUNING.talismans.every));

/** The level at which a planet at `level` gains its next point. */
export const nextPointAt = (level: number): number =>
  level < TUNING.talismans.first ? TUNING.talismans.first : TUNING.talismans.first + TUNING.talismans.every * (pointsAt(level));

/** `planet`'s talisman points now, from its level (☉'s from all credited focus, as its level is). */
export const talismanPoints = (state: Pick<GameState, 'planetTime'>, planet: Planet): number => pointsAt(levelOf(state, planet));

/** The points `planet`'s talismans placed in `talismans` cost. */
export const pointsPlaced = (talismans: readonly Talisman[], planet: Planet): number => talismans.reduce((n, t) => n + (t.planet === planet ? t.points : 0), 0);

/** `planet`'s points not placed: what may still be placed. */
export const talismansInHand = (state: Pick<GameState, 'planetTime' | 'talismans'>, planet: Planet): number => talismanPoints(state, planet) - pointsPlaced(state.talismans, planet);

/** The talismans on `cell`. */
export const talismansOn = (talismans: readonly Talisman[], cell: string): Talisman[] => talismans.filter((t) => t.cell === cell);

/** Whether a talisman may stand on `cell`: a cell the hive holds, with a building or without, never hers. */
const holdable = (state: Pick<GameState, 'map'>, cell: string): boolean => state.map.cells[cell]?.side === 'hive';

/** Whether a 1-point talisman of `planet` may be placed on `cell`: a point in hand, and a held cell. */
export const mayPlaceTalisman = (state: GameState, planet: Planet, cell: string): boolean => talismansInHand(state, planet) >= 1 && holdable(state, cell);

/** `state` with a 1-point talisman of `planet` placed on `cell`. */
export const placeTalisman = (state: GameState, planet: Planet, cell: string): GameState => ({ ...state, talismans: [...state.talismans, { planet, cell, points: 1 }] });

/** Whether a talisman of `planet` stands on `cell`, to lift or move. */
export const mayLiftTalisman = (state: Pick<GameState, 'talismans'>, planet: Planet, cell: string): boolean => state.talismans.some((t) => t.planet === planet && t.cell === cell);

/** `talismans` with one of `planet`'s on `cell` taken off. */
const without = (talismans: readonly Talisman[], planet: Planet, cell: string): Talisman[] => {
  const i = talismans.findIndex((t) => t.planet === planet && t.cell === cell);
  return i < 0 ? [...talismans] : [...talismans.slice(0, i), ...talismans.slice(i + 1)];
};

/** `state` with one of `planet`'s talismans on `cell` back in its planet's hand. */
export const liftTalisman = (state: GameState, planet: Planet, cell: string): GameState => ({ ...state, talismans: without(state.talismans, planet, cell) });

/** Whether one of `planet`'s talismans on `from` may move to `to`: one stands there, and `to` is another held cell. */
export const mayMoveTalisman = (state: GameState, planet: Planet, from: string, to: string): boolean => from !== to && mayLiftTalisman(state, planet, from) && holdable(state, to);

/** `state` with one of `planet`'s talismans moved from `from` to `to`, at no cost. */
export const moveTalisman = (state: GameState, planet: Planet, from: string, to: string): GameState => ({ ...state, talismans: [...without(state.talismans, planet, from), { planet, cell: to, points: 1 }] });

/** `talismans` with every one on `cell` gone back to its planet: her husk took the cell. */
export const lostWith = (talismans: readonly Talisman[], cell: string): readonly Talisman[] => (talismans.some((t) => t.cell === cell) ? talismans.filter((t) => t.cell !== cell) : talismans);

/** The area a talisman on `cell` acts on: its cell and the cells beside it. */
export const areaOf = (shell: Shell, cell: string): string[] => [cell, ...neighbours(shell, cell)];

/** How many of `planet`'s 1-point talismans reach each cell: one for each whose area holds it, stacking. */
export function reachOf(shell: Shell, talismans: readonly Talisman[], planet: Planet): ReadonlyMap<string, number> {
  const out = new Map<string, number>();
  for (const t of talismans) if (t.planet === planet) for (const k of areaOf(shell, t.cell)) out.set(k, (out.get(k) ?? 0) + t.points);
  return out;
}

/** One talisman's step for `planet`: `talismans.step` × its blessing's step, × `own` in its habit's session (ADR 0022, 0029). */
export const talismanStep = (state: Partial<Pick<GameState, 'session' | 'habits'>>, planet: Planet): number => TUNING.blessings[planet] * TUNING.talismans.step * ownFactor(state, planet);

/** For each cell, the factor `planet`'s talismans give its rate there: `1 + step × talismans reaching it` (1 where none reach). */
export function talismanFactors(state: Pick<GameState, 'talismans' | 'ladder' | 'map'> & Partial<Pick<GameState, 'session' | 'habits'>>, planet: Planet, talismans = state.talismans): (key: string) => number {
  const reach = reachOf(shellOf(state), talismans, planet);
  if (reach.size === 0) return () => 1;
  const step = talismanStep(state, planet);
  return (key) => 1 + step * (reach.get(key) ?? 0);
}

/** One planet's talismans as the planet row and its Inspector read them: its points, those placed, those in hand, and the level its next point comes at. */
export interface TalismanReadout {
  readonly planet: Planet;
  readonly points: number;
  readonly placed: number;
  readonly inHand: number;
  readonly nextAt: number;
}

/** Each planet's talismans, in Tree order. */
export const talismanReadout = (state: Pick<GameState, 'planetTime' | 'talismans'>): TalismanReadout[] =>
  PLANETS.map((planet) => {
    const points = talismanPoints(state, planet);
    const placed = pointsPlaced(state.talismans, planet);
    return { planet, points, placed, inHand: points - placed, nextAt: nextPointAt(levelOf(state, planet)) };
  });

/** A factor to two decimal places at most: `1.1`, `1.05`. */
const times = (x: number): string => String(Math.round(x * 100) / 100);

/** What `n` of `planet`'s 1-point talismans together do on their area now, as the Inspector reads it, every number shown: `strike ×1.1`. */
export function talismanEffect(state: Partial<Pick<GameState, 'session' | 'habits'>>, planet: Planet, n = 1): string {
  const f = times(1 + n * talismanStep(state, planet));
  switch (planet) {
    case 'Sun':
      return `warmth ×${f}`;
    case 'Moon':
      return `her husks take ÷${f} in a breather`;
    case 'Mercury':
      return `her recovery ÷${f}`;
    case 'Venus':
      return `a comb asks ${Math.min(100, Math.round(n * TUNING.talismans.venus * ownFactor(state, 'Venus') * 100))}% fewer workers`;
    case 'Mars':
      return `strike ×${f}`;
    case 'Jupiter':
      return `nurses hatch ×${f}`;
    case 'Saturn':
      return `wax laid ×${f}`;
  }
}
