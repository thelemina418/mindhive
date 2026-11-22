/**
 * The arc (progression-map.md): which of the four macro stages the game is in.
 * Derived from state, never stored (ADR 0006), so it cannot drift from the
 * facts that define it. Every value that differs by arc is looked up by it.
 */
import { TUNING, type BuiltArc, type Element, type ResistanceTable } from './catalogue';
import { keyOf, ring, type Hex, type Hive, type Planet } from './hive';

/** The arc the game is in: Nigredo until the first swarm, Albedo after it. */
export function arcOf(state: { readonly swarms: number }): BuiltArc {
  return state.swarms === 0 ? 'Nigredo' : 'Albedo';
}

/** What an arc decides about the hive (the Goal list is keyed by arc in `goal.ts`). */
export interface ArcRules {
  /** The hive's max radius: rings 1 to this are mapped, the rest unmapped. */
  readonly radius: number;
  readonly resistance: ResistanceTable;
  /** The elements a qliphah may be locked to: those the arc can make. */
  readonly lockElements: readonly Element[];
  /** Whether the hive targets the next qliphah itself when a conquest completes. */
  readonly automatedTargeting: boolean;
}

/**
 * Each arc's fixed rules (progression-map.md). Albedo reaches ring 3, where
 * the ♂ and ♃ sanctums sit, and targets automatically (06-albedo.md).
 */
const RULES: Readonly<Record<BuiltArc, Pick<ArcRules, 'radius' | 'automatedTargeting'>>> = {
  Nigredo: { radius: 2, automatedTargeting: false },
  Albedo: { radius: 3, automatedTargeting: true },
};

/** `arc`'s rules: its radius and targeting, and its tuned resistance table and lock elements. */
export function arcRules(arc: BuiltArc): ArcRules {
  return { ...RULES[arc], resistance: TUNING.resistance[arc], lockElements: TUNING.lockElements[arc] };
}

/**
 * The sanctums mapped beyond the arc's radius: ♄'s, the one cell spec 06
 * maps past Albedo's ring 3 (reachable, never targetable).
 */
const MAPPED_BEYOND_RADIUS: readonly Planet[] = ['Saturn'];

/** Whether `cell` is mapped: within the arc's radius, or a sanctum mapped beyond it. */
export function isMapped(hive: Hive, cell: Hex): boolean {
  if (ring(cell) <= hive.maxRadius) return true;
  const at = hive.cells[keyOf(cell)];
  return at?.kind === 'sealed' && at.sanctum !== null && MAPPED_BEYOND_RADIUS.includes(at.sanctum);
}

/**
 * The lock elements an unsealed planet adds, for any arc: the tint its first
 * variety makes, which no earlier glyph can (spec 06: Fire once ♂ is
 * unsealed). ☿ and ♀ add none, since every arc's own list already holds Air
 * and Earth.
 */
const UNSEALED_LOCKS: Readonly<Partial<Record<Planet, Element>>> = { Mars: 'Fire' };

/**
 * The elements a new hive's qliphoth may be locked to: `arc`'s own, then each
 * one a planet in `unsealed` adds. Read when a hive is generated, so a lock
 * never asks for a tint the player could not make when the hive was founded.
 */
export function lockElements(arc: BuiltArc, unsealed: readonly Planet[]): readonly Element[] {
  const own = TUNING.lockElements[arc];
  const added = unsealed.flatMap((p) => UNSEALED_LOCKS[p] ?? []);
  return [...own, ...added.filter((e) => !own.includes(e))];
}
