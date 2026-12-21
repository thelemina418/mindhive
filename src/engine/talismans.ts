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
import { dreaming, type Dreamer } from './virtues';
import { levelOf } from './levels';
import { HEART, neighbours } from './map';
import { PLANETS, type Planet } from './planets';
import { shellOf, type Shell } from './shells';
import { TUNING } from './tuning';
import type { GameState, Talisman } from './state';
import type { TalismanPoints } from './hive-state';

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

/** The talisman on top of `cell`: the last placed or moved there, which a drag carries (spec 07, Talismans); null with none. */
export const talismanOnTop = (state: Pick<GameState, 'talismans'>, cell: string): Talisman | null => talismansOn(state.talismans, cell).at(-1) ?? null;

/** The talismans on `cell` now, as the map and the Inspector read them: by planet in the planets' order, the cheapest first. */
export const talismansAt = (state: Pick<GameState, 'talismans'>, cell: string): Talisman[] =>
  PLANETS.flatMap((p) => talismansOn(state.talismans, cell).filter((t) => t.planet === p).sort((a, b) => a.points - b.points));

/** Whether a talisman may stand on `cell`: a cell the hive holds, with a building or without, never hers. */
const holdable = (state: Pick<GameState, 'map'>, cell: string): boolean => state.map.cells[cell]?.side === 'hive';

/** Whether a talisman of `planet` costing `points` may be placed on `cell`: the points in hand, a held cell, and for a 3-point one none of the planet's placed yet (one a planet, #433). */
export const mayPlaceTalisman = (state: GameState, planet: Planet, cell: string, points: TalismanPoints = 1): boolean =>
  talismansInHand(state, planet) >= points && holdable(state, cell) && (points < 3 || !state.talismans.some((t) => t.planet === planet && t.points === 3));

/** `state` with a talisman of `planet` costing `points` placed on `cell`. */
export const placeTalisman = (state: GameState, planet: Planet, cell: string, points: TalismanPoints = 1): GameState => ({ ...state, talismans: [...state.talismans, { planet, cell, points }] });

/** The first of `planet`'s talismans on `cell` in `talismans`, of `points` where named: -1 with none. */
const indexOf = (talismans: readonly Talisman[], planet: Planet, cell: string, points?: TalismanPoints): number =>
  talismans.findIndex((t) => t.planet === planet && t.cell === cell && (points === undefined || t.points === points));

/** Whether a talisman of `planet` (of `points`, where named) stands on `cell`, to lift or move. */
export const mayLiftTalisman = (state: Pick<GameState, 'talismans'>, planet: Planet, cell: string, points?: TalismanPoints): boolean => indexOf(state.talismans, planet, cell, points) >= 0;

/** `talismans` with one of `planet`'s on `cell` (of `points`, where named) taken off, and the one taken. */
const without = (talismans: readonly Talisman[], planet: Planet, cell: string, points?: TalismanPoints): { rest: Talisman[]; gone: Talisman | null } => {
  const i = indexOf(talismans, planet, cell, points);
  return i < 0 ? { rest: [...talismans], gone: null } : { rest: [...talismans.slice(0, i), ...talismans.slice(i + 1)], gone: talismans[i]! };
};

/** `state` with one of `planet`'s talismans on `cell` (of `points`, where named) back in its planet's hand. */
export const liftTalisman = (state: GameState, planet: Planet, cell: string, points?: TalismanPoints): GameState => ({ ...state, talismans: without(state.talismans, planet, cell, points).rest });

/** Whether one of `planet`'s talismans (of `points`, where named) on `from` may move to `to`: one stands there, and `to` is another held cell. */
export const mayMoveTalisman = (state: GameState, planet: Planet, from: string, to: string, points?: TalismanPoints): boolean =>
  from !== to && mayLiftTalisman(state, planet, from, points) && holdable(state, to);

/** `state` with one of `planet`'s talismans (of `points`, where named) moved from `from` to `to`, at no cost, keeping its points. */
export const moveTalisman = (state: GameState, planet: Planet, from: string, to: string, points?: TalismanPoints): GameState => {
  const { rest, gone } = without(state.talismans, planet, from, points);
  return gone === null ? state : { ...state, talismans: [...rest, { ...gone, cell: to }] };
};

/** `talismans` with every one on `cell` gone back to its planet: her husk took the cell. */
export const lostWith = (talismans: readonly Talisman[], cell: string): readonly Talisman[] => (talismans.some((t) => t.cell === cell) ? talismans.filter((t) => t.cell !== cell) : talismans);

/** The area a talisman on `cell` acts on: its cell and the cells beside it. */
export const areaOf = (shell: Shell, cell: string): string[] => [cell, ...neighbours(shell, cell)];

/** How many of `planet`'s 1-point talismans reach each cell, each counted × `weight` (1 when absent): one for each whose area holds it, stacking. A 2-point or 3-point talisman is a rule, not a step, and counts none (#428, #433). */
export function reachOf(shell: Shell, talismans: readonly Talisman[], planet: Planet, weight: (t: Talisman) => number = () => 1): ReadonlyMap<string, number> {
  const out = new Map<string, number>();
  for (const t of talismans) if (t.planet === planet && t.points === 1) for (const k of areaOf(shell, t.cell)) out.set(k, (out.get(k) ?? 0) + weight(t));
  return out;
}

/** One talisman's step for `planet`: `talismans.step` × its blessing's step, × `own` in its habit's session (ADR 0022, 0029). */
export const talismanStep = (state: Partial<Pick<GameState, 'session' | 'habits'>> & Dreamer, planet: Planet): number => TUNING.blessings[planet] * TUNING.talismans.step * ownFactor(state, planet);

/** What each of `talismans` counts for as a step now: in a breather, one of another planet standing on or beside ☽'s 3-point talisman acts by `TUNING.somnium` (spec 07, #433, whether or not the hive holds Somnium), but never twice on one whose planet Somnium picks, already that strong (`ownFactor`); else 1. */
export function dreamWeight(shell: Shell, talismans: readonly Talisman[], session?: Pick<GameState, 'session'>['session'], picks: readonly Planet[] = []): (t: Talisman) => number {
  if (session?.mode !== 'breather') return () => 1;
  const dream = new Set(talismans.filter((t) => t.planet === 'Moon' && t.points === 3).flatMap((t) => areaOf(shell, t.cell)));
  return (t) => (t.planet !== 'Moon' && dream.has(t.cell) && !picks.includes(t.planet) ? TUNING.somnium : 1);
}

/** For each cell, the factor `planet`'s talismans give its rate there: `1 + step × talismans reaching it` (1 where none reach), those beside ☽'s 3-point one counted by Somnium's factor in a breather. */
export function talismanFactors(state: Pick<GameState, 'talismans' | 'ladder' | 'map'> & Partial<Pick<GameState, 'session' | 'habits' | 'somnium' | 'planetTime'>>, planet: Planet, talismans = state.talismans): (key: string) => number {
  const shell = shellOf(state);
  const reach = reachOf(shell, talismans, planet, dreamWeight(shell, talismans, state.session, dreaming(state)));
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
export function talismanEffect(state: Partial<Pick<GameState, 'session' | 'habits'>> & Dreamer, planet: Planet, n = 1): string {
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

/** What each planet's 2-point and 3-point talisman does (spec 07, #428, #433), as the Inspector reads it. */
const RULES: Readonly<Record<Planet, readonly [string, string]>> = {
  Sun: ['a second source of warmth', 'no warmth lost on its way to the Heart'],
  Moon: ['her husks pass over it in a breather', 'talismans beside it act by Somnium in a breather'],
  Mercury: ['taking her cells beside it raises no alarm', 'her husks strike it first'],
  Venus: ['worked as a deposit', 'no comb lower than one below its own'],
  Mars: ['soldiers strike two away', 'no cap across its edges'],
  Jupiter: ['buildings a level higher', 'its building costs no propolis'],
  Saturn: ['emptied walls keep their scaffolds', 'gives its wax first for the cells beside it'],
};

/** What `planet`'s talisman of `points` (2 or 3) does: `soldiers strike two away`. */
export const talismanRule = (planet: Planet, points: 2 | 3): string => RULES[planet][points - 2]!;

/** Whether one of `planet`'s talismans of `points` could be placed now (on the Heart, always held): its points in hand, and for a 3-point one none placed. */
export const mayArmTalisman = (state: GameState, planet: Planet, points: TalismanPoints): boolean => mayPlaceTalisman(state, planet, HEART, points);
