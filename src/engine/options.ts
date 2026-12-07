/**
 * Options (spec 07, Settled): what a planet's level grants at set levels, in
 * its domain. Derived from planet time through `planetLevel`, never stored,
 * so nothing can take one away or hold one the hours don't support. Pure.
 */
import { levelOf, levelProgress, levelThreshold } from './levels';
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

/** Whether `grant` is allowance points, not a named kind or caste. */
export const isAllowance = (grant: Grant): grant is Extract<Grant, { type: 'allowance' }> => grant.type === 'allowance';

/** What a set of grants comes to: the castes, the building kinds, and the allowance points summed. */
export interface OptionsHeld {
  readonly castes: readonly GrantedCaste[];
  readonly kinds: readonly BuildingKind[];
  readonly allowance: number;
}

/** `grants` sorted by type, kinds and castes in their order, the allowance points summed: the one place a grant's type is split out. */
export const gather = (grants: readonly Grant[]): OptionsHeld => ({
  castes: grants.flatMap((g) => (g.type === 'caste' ? [g.caste] : [])),
  kinds: grants.flatMap((g) => (g.type === 'kind' ? [g.kind] : [])),
  allowance: grants.reduce((n, g) => n + (isAllowance(g) ? g.points : 0), 0),
});

/** The building kinds any option grants, in the table's order (the spur and the nectary). */
export const grantableKinds = (): readonly BuildingKind[] => gather(TUNING.options.map((o) => o.grant)).kinds;

/** The grants of `planet`'s levels above `from` up to `to`, in the table's order. */
export const grantsBetween = (planet: Planet, from: number, to: number): Grant[] =>
  TUNING.options.filter((o) => o.planet === planet && o.level > from && o.level <= to).map((o) => o.grant);

/** One row of the option table: at `level`, `planet` grants `grant`. */
export interface Option {
  readonly planet: Planet;
  readonly level: number;
  readonly grant: Grant;
}

/** The option rows `state`'s planet levels have reached, in the table's order. */
export const optionsReached = (state: Pick<GameState, 'planetTime'>): Option[] => TUNING.options.filter((o) => levelOf(state, o.planet) >= o.level);

/** What the planets grant now (spec 07, Engine): the castes held, the building kinds held, and the allowance points granted. */
export const optionsHeld = (state: Pick<GameState, 'planetTime'>): OptionsHeld => gather(optionsReached(state).map((o) => o.grant));

/** Whether the planets grant the nurse now: ♃'s level 3 (spec 07, The options). */
export const holdsNurses = (state: Pick<GameState, 'planetTime'>): boolean => optionsHeld(state).castes.includes('nurse');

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
