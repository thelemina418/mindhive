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

/**
 * The size of a step of Dignity the UI names as the next: a tenth of its
 * multiplier. The curve is continuous; a step is where the readout says to
 * look next. When Dignity rises in steps (#192) this gives way to them.
 */
const DIGNITY_STEP = 0.1;

/** A step of Dignity: the factor, and the hours this hive at which it is reached. */
export interface DignityStep {
  readonly factor: number;
  readonly at: number;
}

/**
 * The next step past `hours` of Dignity: the next tenth of its multiplier and
 * the hours it is reached at (×1.1 at 1 h, ×1.2 at 3 h, ×1.3 at 7 h with
 * k = 0.1). The inverse of `dignityFactor`. The curve has no last step, so
 * there is always a next; when Dignity rises in steps (#192) the last will
 * have none, which `PlanetStanding`'s `next` already allows (null).
 */
export function nextDignity(hours: number): DignityStep {
  const perStep = DIGNITY_STEP / TUNING.dignity.k;
  const reached = hours > 0 ? Math.floor(Math.log2(1 + hours) / perStep + 1e-9) : 0;
  const n = reached + 1;
  return { factor: Math.round((1 + n * DIGNITY_STEP) * 1e9) / 1e9, at: 2 ** (n * perStep) - 1 };
}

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
