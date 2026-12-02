/**
 * Dignity (spec 14): a planet's standing in this hive, built by credited
 * focus time on its habit since the hive was founded and cleared by a swarm.
 * It multiplies the qi on every route through one of the planet's glyphs by
 * `dignityFactor`, once per route. ☉ has none. Pure.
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

/** `state` with each planet's seconds in `planets` added to its Dignity, ☉'s ignored. */
export function dignify<S extends Pick<GameState, 'dignity'>>(state: S, planets: Readonly<Partial<Record<Planet, number>>>): S {
  const add = (Object.entries(planets) as [Planet, number][]).filter(([p, s]) => p !== 'Sun' && s > 0);
  if (add.length === 0) return state;
  const dignity = { ...state.dignity };
  for (const [p, s] of add) dignity[p] = (dignity[p] ?? 0) + s;
  return { ...state, dignity };
}

/** A planet's Dignity in `state`'s hive; ☉'s is always none. */
export function planetDignity(state: Dignified, planet: Planet): PlanetDignity {
  const hours = planet === 'Sun' ? 0 : (state.dignity?.[planet] ?? 0) / 3600;
  return { hours, factor: dignityFactor(hours) };
}

/** The planets with Dignity above none this hive, ☉ never among them. */
export const dignityPlanets = (state: Dignified): Planet[] =>
  (Object.keys(state.dignity ?? {}) as Planet[]).filter((p) => planetDignity(state, p).hours > 0);
