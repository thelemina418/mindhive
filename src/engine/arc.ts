/**
 * The arc (progression-map.md): which of the four macro stages the game is in.
 * Derived from state, never stored (ADR 0006), so it cannot drift from the
 * facts that define it. Every value that differs by arc is looked up by it.
 */
import { TUNING, type BuiltArc, type Element, type ResistanceTable } from './catalogue';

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
 * Each arc's fixed rules (progression-map.md). Albedo targets automatically
 * (06-albedo.md); it holds Nigredo's radius until spec 06 gives it radius 3.
 */
const RULES: Readonly<Record<BuiltArc, Pick<ArcRules, 'radius' | 'automatedTargeting'>>> = {
  Nigredo: { radius: 2, automatedTargeting: false },
  Albedo: { radius: 2, automatedTargeting: true },
};

/** `arc`'s rules: its radius and targeting, and its tuned resistance table and lock elements. */
export function arcRules(arc: BuiltArc): ArcRules {
  return { ...RULES[arc], resistance: TUNING.resistance[arc], lockElements: TUNING.lockElements[arc] };
}
