/**
 * Dignity (spec 14): a planet's standing in this hive, built by credited
 * focus time on its habit since the hive was founded and cleared by a swarm.
 * It multiplies the qi on every route through one of the planet's glyphs by
 * `dignityFactor`, once per route. ☉'s habit builds it too (ADR 0013). Pure.
 *
 * Credited time joins Dignity when it settles: a session's trusted time as
 * the session ends, held time once answered Working. So the hive's rates
 * hold still through a session, and one long advance makes what many short
 * ones do.
 */
import type { Planet } from './hive';
import type { GameState } from './state';
import { TUNING } from './tuning';

/** Whatever holds a hive's Dignity; a state without it has none. */
type Dignified = { readonly dignity?: GameState['dignity'] };

/** One planet's Dignity: its credited hours this hive and the factor they give. */
export interface PlanetDignity {
  readonly hours: number;
  readonly factor: number;
}

/** The factor `hours` of Dignity give a route: 1 + k·log₂(1 + h), ×1 at none. */
export const dignityFactor = (hours: number): number => (hours > 0 ? 1 + TUNING.dignity.k * Math.log2(1 + hours) : 1);

/** How many pips the planet row draws for a planet's Dignity, filled or not. */
export const DIGNITY_PIPS = 5;

/**
 * How many of a planet's `DIGNITY_PIPS` pips `hours` of Dignity fill: one per
 * doubling (pip n fills past 2^(n−1) − 1 h: 0, 1, 3, 7, 15 h), none at none.
 * The same log₂(1 + h) as `dignityFactor`.
 */
export const dignityPips = (hours: number): number =>
  hours > 0 ? Math.min(DIGNITY_PIPS, Math.max(1, Math.ceil(Math.log2(1 + hours) - 1e-9))) : 0;

/** The hours past which the next pip fills with `pips` filled, 2^pips − 1, or null once all are. */
export const nextPipAt = (pips: number): number | null => (pips < DIGNITY_PIPS ? 2 ** pips - 1 : null);

/** `state` with each planet's seconds in `planets` added to its Dignity. */
export function dignify<S extends Pick<GameState, 'dignity'>>(state: S, planets: Readonly<Partial<Record<Planet, number>>>): S {
  const add = (Object.entries(planets) as [Planet, number][]).filter(([, s]) => s > 0);
  if (add.length === 0) return state;
  const dignity = { ...state.dignity };
  for (const [p, s] of add) dignity[p] = (dignity[p] ?? 0) + s;
  return { ...state, dignity };
}

/** A planet's Dignity in `state`'s hive. */
export function planetDignity(state: Dignified, planet: Planet): PlanetDignity {
  const hours = (state.dignity?.[planet] ?? 0) / 3600;
  return { hours, factor: dignityFactor(hours) };
}

/** The planets with Dignity above none this hive. */
export const dignityPlanets = (state: Dignified): Planet[] =>
  (Object.keys(state.dignity ?? {}) as Planet[]).filter((p) => planetDignity(state, p).hours > 0);
