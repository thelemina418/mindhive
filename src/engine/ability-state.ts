/**
 * The abilities (spec 09, Pollen and abilities; GLOSSARY.md, Ability; #486):
 * each building's pair at each level that offers one, always the same. A
 * hive keeps those it has taken, in the order it took them, and the swarm
 * clears them. Imports nothing but types, so the state may hold them. Pure.
 */
import type { BuildingKind } from './hive-state';

/** The pairs of level 5, by the building that offers them. */
export const PAIRS = {
  heart: ['richGround', 'openMeadow'],
  nursery: ['broodSong', 'quickStudies'],
  lodge: ['foundations', 'scaffolding'],
  armoury: ['spearhead', 'rams'],
  chandlery: ['thickWax', 'burningWax'],
  shrine: ['choir', 'unveiling'],
  'dance floor': ['fullBaskets', 'waggleDance'],
} as const satisfies Record<BuildingKind, readonly [string, string]>;

export type AbilityId = (typeof PAIRS)[BuildingKind][number];

/** Every ability there is, in the buildings' order. */
export const ABILITIES: readonly AbilityId[] = Object.values(PAIRS).flat();

/** The building that offers `ability`. */
export const offeredBy = (ability: AbilityId): BuildingKind => (Object.keys(PAIRS) as BuildingKind[]).find((k) => (PAIRS[k] as readonly AbilityId[]).includes(ability))!;
