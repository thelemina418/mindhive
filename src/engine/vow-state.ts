/** The vows' state (spec 17, #194), as types and the empty value, shared by `state.ts` and the vow modules. Imports nothing. */

/** The four vows (GLOSSARY: Vow), in the bivouac's order. */
export type VowId = 'Regrowth' | 'Hardening' | 'Wards' | 'Weight';

/**
 * The vows' state: `taken`, the vows binding the hive, in the order taken;
 * `fulfilled`, each vow a hive bound by it has fulfilled, for good, in the
 * order fulfilled; `rewards`, the fulfilled vows whose rewards act in this
 * hive: those fulfilled when it was founded (a reward takes effect from the
 * next hive founded).
 */
export interface Vows {
  readonly taken: readonly VowId[];
  readonly fulfilled: readonly VowId[];
  readonly rewards: readonly VowId[];
}

/** No vow taken, fulfilled or rewarding: a new game's. */
export const NO_VOWS: Vows = { taken: [], fulfilled: [], rewards: [] };
