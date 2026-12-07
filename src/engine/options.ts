/**
 * Options (spec 07, Settled): what a planet's level grants at set levels, in
 * its domain. Derived from planet time through `planetLevel`, never stored,
 * so nothing can take one away or hold one the hours don't support. Pure.
 */
import { levelProgress, levelThreshold, planetLevel } from './levels';
import { activeHabits } from './habit-lookups';
import { blessing, BLESSING_EFFECT } from './blessings';
import { PLANETS, type Planet } from './planets';
import { TUNING } from './tuning';
import type { BuildingKind, GameState } from './state';

/** A caste a planet grants: the nurse (spec 07, The kinds and the caste). Workers and soldiers are every hive's. */
export type GrantedCaste = 'nurse';

/** What an option grants: allowance points, a building kind, or a caste. */
export type Grant =
  | { readonly type: 'allowance'; readonly points: number }
  | { readonly type: 'kind'; readonly kind: BuildingKind }
  | { readonly type: 'caste'; readonly caste: GrantedCaste };

/** A grant as the readouts name it: `allowance +1`, or the kind or caste, `spur`, `nurse`. */
export const grantName = (grant: Grant): string => (grant.type === 'allowance' ? `allowance +${grant.points}` : grant.type === 'kind' ? grant.kind : grant.caste);

/** The allowance points `grant` gives: none for a kind. */
export const pointsOf = (grant: Grant): number => (grant.type === 'allowance' ? grant.points : 0);

/** The grants of `planet`'s levels above `from` up to `to`, in the table's order. */
export const grantsBetween = (planet: Planet, from: number, to: number): Grant[] =>
  TUNING.options.filter((o) => o.planet === planet && o.level > from && o.level <= to).map((o) => o.grant);

/** One row of the option table: at `level`, `planet` grants `grant`. */
export interface Option {
  readonly planet: Planet;
  readonly level: number;
  readonly grant: Grant;
}

/** `planet`'s level now, from its credited time. */
export const levelOf = (state: Pick<GameState, 'planetTime'>, planet: Planet): number => planetLevel(state.planetTime[planet] ?? 0, planet);

/** The option rows `state`'s planet levels have reached, in the table's order. */
export const optionsReached = (state: Pick<GameState, 'planetTime'>): Option[] => TUNING.options.filter((o) => levelOf(state, o.planet) >= o.level);

/** What the planets grant now (spec 07, Engine): the allowance points granted. */
export const optionsHeld = (state: Pick<GameState, 'planetTime'>): { allowance: number } => ({
  allowance: optionsReached(state).reduce((n, o) => n + pointsOf(o.grant), 0),
});

/** The building kinds the planets grant now, in the table's order. */
export const kindsGranted = (state: Pick<GameState, 'planetTime'>): BuildingKind[] => optionsReached(state).flatMap((o) => (o.grant.type === 'kind' ? [o.grant.kind] : []));

/** Whether the planets grant the nurse now: ♃'s level 3 (spec 07, The options). */
export const holdsNurses = (state: Pick<GameState, 'planetTime'>): boolean => optionsReached(state).some((o) => o.grant.type === 'caste' && o.grant.caste === 'nurse');

/** The allowance points each planet grants now, in Tree order, the planets granting none left out. */
export const pointsByPlanet = (state: Pick<GameState, 'planetTime'>): { planet: Planet; points: number }[] =>
  PLANETS.map((planet) => ({ planet, points: optionsReached(state).reduce((n, o) => n + (o.planet === planet ? pointsOf(o.grant) : 0), 0) })).filter((p) => p.points > 0);

/** Whether the planet row is disclosed (spec 07, Disclosure): any planet has granted an option. Derived: no flag. */
export const showsPlanets = (state: Pick<GameState, 'planetTime'>): boolean => optionsReached(state).length > 0;

/** One planet as the planet row and its Inspector read it (spec 07, Engine). */
export interface PlanetReadout {
  readonly planet: Planet;
  readonly level: number;
  /** Its credited hours. */
  readonly hours: number;
  /** The credited hours its next level still needs. */
  readonly toNext: number;
  /** Its blessing now: the rate it acts on and its factor. */
  readonly blessing: { readonly effect: string; readonly factor: number };
  /** The options its level has granted, in the table's order. */
  readonly granted: readonly Grant[];
  /** Its next option not yet granted, or null with none left. */
  readonly next: { readonly level: number; readonly grant: Grant } | null;
  /** The id of the active habit attuned to it, or null with none. */
  readonly habit: string | null;
}

/** Each planet in Tree order, as `PlanetReadout` reads it. */
export const planetReadout = (state: Pick<GameState, 'planetTime' | 'habits'>): PlanetReadout[] =>
  PLANETS.map((planet) => {
    const { level, hours } = levelProgress(state, planet);
    const rows = [...TUNING.options.filter((o) => o.planet === planet)].sort((a, b) => a.level - b.level);
    const next = rows.find((o) => o.level > level);
    return {
      planet,
      level,
      hours,
      toNext: levelThreshold(level + 1, planet) - hours,
      blessing: { effect: BLESSING_EFFECT[planet], factor: blessing(state, planet) },
      granted: rows.filter((o) => o.level <= level).map((o) => o.grant),
      next: next ? { level: next.level, grant: next.grant } : null,
      habit: activeHabits(state).find((h) => h.planet === planet)?.id ?? null,
    };
  });
