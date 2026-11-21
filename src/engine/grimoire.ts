/**
 * The Grimoire's engine side (03-cadence.md, Grimoire): which concepts have
 * appeared in play, and which the player has opened. The entries' words live
 * in the UI; here are only the predicates that reveal them. Pure.
 */
import type { Planet } from './hive';
import { isBreather, type GameState } from './engine';
import { TUNING } from './catalogue';
import { hiveRates } from './routing';
import { planetLevel } from './levels';
import { gt, ZERO } from './num';

/** The planet levels that, in Nigredo, bring a Grimoire entry for the variety to come. */
export const MILESTONES = [3, 7, 12] as const;
export type Milestone = (typeof MILESTONES)[number];

/** A concept the Grimoire can hold: a fixed one, or a planet's variety to come at a milestone level. */
export type Concept =
  | 'Heart'
  | 'Qliphoth'
  | 'Sun'
  | 'Moon'
  | 'Route'
  | 'Tint'
  | 'Paths'
  | 'Tide'
  | 'Breather'
  | `${Planet} ${Milestone}`;

/** The fixed concepts, in the Grimoire's order; milestone entries follow them. */
export const CONCEPTS = ['Heart', 'Qliphoth', 'Sun', 'Moon', 'Route', 'Tint', 'Paths', 'Tide', 'Breather'] as const;

/** What the save keeps: the concepts that have appeared and those opened, each in the order it happened. */
export interface Grimoire {
  readonly appeared: readonly Concept[];
  readonly seen: readonly Concept[];
}

export const openingGrimoire = (): Grimoire => ({ appeared: ['Heart', 'Qliphoth'], seen: [] });

/** One entry as the view lists it. */
export interface GrimoireEntry {
  readonly concept: Concept;
  readonly seen: boolean;
}

/** The order entries are listed in: the fixed concepts, then milestones by planet and level. */
const rank = (c: Concept): number => {
  const fixed = (CONCEPTS as readonly string[]).indexOf(c);
  return fixed >= 0 ? fixed : CONCEPTS.length;
};

/** The appeared entries, in the Grimoire's order, each with whether it has been opened. */
export function grimoireEntries(state: { readonly grimoire: Grimoire }): readonly GrimoireEntry[] {
  const { appeared, seen } = state.grimoire;
  return [...appeared]
    .map((concept, i) => ({ concept, i }))
    .sort((a, b) => rank(a.concept) - rank(b.concept) || a.i - b.i)
    .map(({ concept }) => ({ concept, seen: seen.includes(concept) }));
}

/** Whether any appeared entry is still unopened: the Grimoire entry point's quiet dot. */
export const hasUnseen = (state: { readonly grimoire: Grimoire }): boolean =>
  state.grimoire.appeared.some((c) => !state.grimoire.seen.includes(c));

/** Whether a glyph of `planet` stands on the hive. */
const placed = (state: GameState, planet: Planet) =>
  Object.values(state.hive.contents).some((c) => c.kind === 'glyph' && c.planet === planet);

/**
 * When each fixed concept appears, judged from the state alone. Heart and
 * Qliphoth are there from the first screen.
 */
const PREDICATES: Record<(typeof CONCEPTS)[number], (state: GameState) => boolean> = {
  Heart: () => true,
  Qliphoth: () => true,
  Sun: (s) => placed(s, 'Sun'),
  Moon: (s) => placed(s, 'Moon'),
  // A source whose qi reaches the Heart; the layout's flow rates are cached per hive.
  Route: (s) => hiveRates(s).routes.some((r) => r.cells !== null),
  // Qi arriving at the Heart with a tint: the last entry of a route's tints.
  Tint: (s) => hiveRates(s).routes.some((r) => !!r.tints?.[r.tints.length - 1]),
  Paths: (s) => hiveRates(s).paths.length > 0,
  // Tide held, being released, or released by a breather already run.
  Tide: (s) =>
    gt(s.tide, ZERO) ||
    (!!s.breather && gt(s.breather.tide, ZERO)) ||
    s.history.some((e) => isBreather(e) && gt(e.released, ZERO)),
  // A breather banked now, running, run, or once banked by a session long enough.
  Breather: (s) =>
    s.banked !== null ||
    s.breather !== null ||
    s.history.some((e) => isBreather(e) || e.credited >= TUNING.banking.minCredited),
};

/** The variety-to-come entries each planet's credited time has reached. */
const milestones = (state: GameState): Concept[] =>
  (Object.entries(state.planetTime) as [Planet, number][]).flatMap(([planet, seconds]) => {
    const level = planetLevel(seconds);
    return MILESTONES.filter((m) => level >= m).map((m): Concept => `${planet} ${m}`);
  });

/** The concepts `state` shows that have not appeared yet. */
function newlyAppeared(state: GameState): Concept[] {
  const has = new Set(state.grimoire.appeared);
  const fixed = CONCEPTS.filter((c) => !has.has(c) && PREDICATES[c](state));
  return [...fixed, ...milestones(state).filter((c) => !has.has(c))];
}

/**
 * Adds every concept `state` now shows to the appeared set, which only grows.
 * Returns the very same state when nothing is new.
 */
export function reveal(state: GameState): GameState {
  const fresh = newlyAppeared(state);
  if (fresh.length === 0) return state;
  return { ...state, grimoire: { ...state.grimoire, appeared: [...state.grimoire.appeared, ...fresh] } };
}

/**
 * Marks an appeared entry as seen, when the player opens it. An entry not yet
 * appeared, or already seen, leaves the very same state.
 */
export function markSeen(state: GameState, concept: Concept): GameState {
  const { appeared, seen } = state.grimoire;
  if (!appeared.includes(concept) || seen.includes(concept)) return state;
  return { ...state, grimoire: { appeared, seen: [...seen, concept] } };
}
