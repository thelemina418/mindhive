/**
 * Options (spec 07, Settled): what a planet's level grants at set levels, in
 * its domain. Derived from planet time through `planetLevel`, never stored,
 * so nothing can take one away or hold one the hours don't support. Pure.
 */
import { levelOf, levelProgress, levelThreshold } from './levels';
import { activeHabits } from './habit-lookups';
import { blessing, BLESSING_EFFECT } from './blessings';
import { PLANETS, type Planet } from './planets';
import { shellOf } from './shells';
import { talismanPoints } from './talismans';
import { TUNING } from './tuning';
import type { BuildingKind, GameState } from './state';

/** What an option grants: propolis, a building kind, or room for champions with no armoury. No caste is a planet's grant (spec 07, The tended hive). */
export type Grant =
  | { readonly type: 'propolis'; readonly propolis: number }
  | { readonly type: 'kind'; readonly kind: BuildingKind }
  | { readonly type: 'champions'; readonly champions: number };

/** A grant as the readouts name it: `propolis +1`, the kind, `nectary`, or `room for a champion`. */
export function grantName(grant: Grant): string {
  if (grant.type === 'propolis') return `propolis +${grant.propolis}`;
  if (grant.type === 'kind') return grant.kind;
  return grant.champions === 1 ? 'room for a champion' : `room for ${grant.champions} champions`;
}

/** Whether `grant` is propolis, not a named kind. */
export const isPropolis = (grant: Grant): grant is Extract<Grant, { type: 'propolis' }> => grant.type === 'propolis';

/** What a set of grants comes to: the building kinds, the propolis summed, and the champions' room summed. */
export interface OptionsHeld {
  readonly kinds: readonly BuildingKind[];
  readonly propolis: number;
  readonly champions: number;
}

/** `grants` sorted by type, kinds in their order, the propolis and the champions' room summed: the one place a grant's type is split out. */
export const gather = (grants: readonly Grant[]): OptionsHeld => ({
  kinds: grants.flatMap((g) => (g.type === 'kind' ? [g.kind] : [])),
  propolis: grants.reduce((n, g) => n + (isPropolis(g) ? g.propolis : 0), 0),
  champions: grants.reduce((n, g) => n + (g.type === 'champions' ? g.champions : 0), 0),
});

/** The building kinds any option grants, in the table's order (the nectary). */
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

/** What the planets grant now (spec 07, Engine): the building kinds held, the propolis granted, and the champions' room. */
export const optionsHeld = (state: Pick<GameState, 'planetTime'>): OptionsHeld => gather(optionsReached(state).map((o) => o.grant));

/** Whether the planet row is disclosed (spec 07, Disclosure): any planet has granted an option, talisman points among them (ADR 0029). Derived: no flag. */
export const showsPlanets = (state: Pick<GameState, 'planetTime'>): boolean => optionsReached(state).length > 0 || PLANETS.some((p) => talismanPoints(state, p) > 0);

/** One planet as the planet row and its Inspector read it (spec 07, Engine). */
export interface PlanetReadout {
  readonly planet: Planet;
  readonly level: number;
  /** Its credited hours. */
  readonly hours: number;
  /** The credited hours its next level still needs. */
  readonly toNext: number;
  /** Its blessing now: the rate it acts on and its factor; null for ♄'s wax on a shell whose heart sends no husks, where nothing of wax is shown (#346). */
  readonly blessing: { readonly effect: string; readonly factor: number } | null;
  /** The options its level has granted, in the table's order. */
  readonly granted: readonly Grant[];
  /** Its next option not yet granted, or null with none left. */
  readonly next: { readonly level: number; readonly grant: Grant } | null;
  /** The id of the active habit attuned to it, or null with none. */
  readonly habit: string | null;
}

/** Each planet in Tree order, as `PlanetReadout` reads it. */
export const planetReadout = (state: Pick<GameState, 'planetTime' | 'habits' | 'ladder' | 'map'>): PlanetReadout[] =>
  PLANETS.map((planet) => {
    const { level, hours } = levelProgress(state, planet);
    const rows = [...TUNING.options.filter((o) => o.planet === planet)].sort((a, b) => a.level - b.level);
    const next = rows.find((o) => o.level > level);
    return {
      planet,
      level,
      hours,
      toNext: levelThreshold(level + 1, planet) - hours,
      blessing: BLESSING_EFFECT[planet] === 'wax' && shellOf(state).husks === null ? null : { effect: BLESSING_EFFECT[planet], factor: blessing(state, planet) },
      granted: rows.filter((o) => o.level <= level).map((o) => o.grant),
      next: next ? { level: next.level, grant: next.grant } : null,
      habit: activeHabits(state).find((h) => h.planet === planet)?.id ?? null,
    };
  });
