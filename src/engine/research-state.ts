/**
 * The research (spec 09, Research; GLOSSARY.md, Research; #716): what a hive's
 * scouts work through with its pollen. What may be researched is each
 * ability, and each building's own boost, which never runs out. Imports
 * nothing but types and the abilities, so the state may hold it. Pure.
 */
import { ABILITIES, PAIRS, type AbilityId } from './ability-state';
import type { BuildingKind } from './hive-state';

/** What may be researched: an ability, or a building's endless boost, named by its building. */
export type ResearchId = AbilityId | BuildingKind;

/** Every building, in the order the abilities are in. */
const KINDS = Object.keys(PAIRS) as readonly BuildingKind[];

/** All there is to research: the abilities, then each building's boost. */
export const RESEARCH: readonly ResearchId[] = [...ABILITIES, ...KINDS];

/** Whether `id` is a building's endless boost. */
export const isEndless = (id: ResearchId): id is BuildingKind => id in PAIRS;

/** A hive's research, which the swarm clears but for `last`. The abilities it has are `state.abilities`. */
export interface Research {
  /** What the scouts study, first first. What can't be studied yet is passed over, and keeps its place. */
  readonly queue: readonly ResearchId[];
  /** The pollen already put into each that isn't done, whether or not it is still in the queue. */
  readonly spent: Readonly<Partial<Record<ResearchId, number>>>;
  /** How many times each building's boost is done; absent for none. */
  readonly endless: Readonly<Partial<Record<BuildingKind, number>>>;
  /** What the hive before this one researched, in its order: what `Same as last time` queues. */
  readonly last: readonly ResearchId[];
}

/** A hive that has researched nothing, and the first. */
export const NO_RESEARCH: Research = { queue: [], spent: {}, endless: {}, last: [] };
