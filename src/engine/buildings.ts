/**
 * Buildings (spec 04, The tended hive, Building kinds; The propolis,
 * placement and sites): the points each kind costs, the propolis, the kinds
 * held, each building's level and the room the levels give, when the
 * buildings panel is disclosed and what it reads, and why a site waits.
 * Where a building goes is the player's placement (`placement.ts`); the hive
 * raises sites in `play`. Pure.
 */
import { propolisTotal } from './strength';
import { TUNING } from './tuning';
import { shellOf } from './shells';
import { BUILDING_KINDS, type BuildingKind, type BuildingLevels, type Buildings, type ByKind, type GameState, type PropolisHeld } from './state';

/** The propolis a kind costs: what its first copies cost. */
export const propolisOf = (kind: BuildingKind): number => TUNING[kind].propolis;

/** The propolis a copy of `kind` costs with `copies` of it already (spec 04, Late buildings): its kind's for the first `copies.free`, then `copies.step` more for each copy after. */
export const priceOfCopy = (kind: BuildingKind, copies: number): number => propolisOf(kind) + TUNING.copies.step * Math.max(0, copies + 1 - TUNING.copies.free);

/** The propolis the next copy of `kind` costs, counting those standing and marked (`priceOfCopy`). */
export const copyPrice = (state: Pick<GameState, 'buildings' | 'sites'>, kind: BuildingKind): number =>
  priceOfCopy(kind, [...Object.values(state.buildings), ...Object.values(state.sites)].filter((k) => k === kind).length);

/** The propolis the building or site of `kind` on `key` holds: what it was placed for. */
export const heldBy = (held: PropolisHeld, key: string, kind: BuildingKind): number => held[key] ?? propolisOf(kind);

/** The propolis the building or site of `kind` on `key` holds in `state` (`heldBy`). */
export const propolisOn = (state: Pick<GameState, 'propolisHeld'>, key: string, kind: BuildingKind): number => heldBy(state.propolisHeld, key, kind);

/** The highest level a building of `kind` is built up to. */
export const topLevel = (kind: BuildingKind): number => TUNING[kind].levels;

/** The building kinds the hive holds, in the buildings panel's order: every kind from the first tending, the chandlery only on a shell that sends husks (spec 04, Not settled: Disclosure). The comb is a deposit's own, not a building (spec 04, Combs and propolis). */
export const kindsHeld = (state: Pick<GameState, 'ladder' | 'map'>): BuildingKind[] => BUILDING_KINDS.filter((kind) => kind !== 'chandlery' || shellOf(state).husks !== null);

/** The points the `buildings` standing and the `sites` marked hold in all, each what it was placed for (`held`): a site holds its points from the moment it is placed. */
export const propolisUsed = (buildings: Buildings, sites: Buildings = {}, held: PropolisHeld = {}): number =>
  [...Object.entries(buildings), ...Object.entries(sites)].reduce((n, [key, kind]) => n + heldBy(held, key, kind), 0);

/** The propolis (spec 04, The tended hive; spec 05): the points buildings and sites hold, and the budget, its base plus the points bought. A hive that stands past its budget (one from a save whose planets granted propolis) keeps what it has, and places nothing more until the budget covers it. */
export const propolis = (state: GameState): { used: number; total: number } => ({ used: propolisUsed(state.buildings, state.sites, state.propolisHeld), total: propolisTotal(state) });

/** Whether the next copy of `kind` would fit the free propolis now. */
export const propolisFree = (state: GameState, kind: BuildingKind): boolean => {
  const { used, total: budget } = propolis(state);
  return used + copyPrice(state, kind) <= budget;
};

/** The level of the building or site on `key` in `levels`: 1 where none is kept. */
export const buildingLevel = (levels: BuildingLevels, key: string): number => levels[key]?.level ?? 1;

/** The levels of every building of `kind` standing among `buildings`, added up: what its room is counted in. */
export const levelsOf = (buildings: Buildings, levels: BuildingLevels, kind: BuildingKind): number =>
  Object.entries(buildings).reduce((n, [key, k]) => (k === kind ? n + buildingLevel(levels, key) : n), 0);

/** All of a count by kind. */
export const total = (counts: ByKind): number => BUILDING_KINDS.reduce((n, kind) => n + counts[kind], 0);

/**
 * Whether the buildings panel is disclosed (spec 04, The tended hive, Not
 * settled: Disclosure): a measure of propolis is free to place, or any
 * building has deployed, stands or is marked as a site.
 */
export const showsBuildings = (state: GameState): boolean => {
  const { used, total: budget } = propolis(state);
  return used < budget || total(state.hive.deployed) > 0 || Object.keys(state.buildings).length > 0 || Object.keys(state.sites).length > 0;
};

/** One kind as the buildings panel reads it, at the next copy's price: `nursery · 1 propolis`. */
export interface KindItem {
  readonly kind: BuildingKind;
  readonly propolis: string;
}

/** A measure of propolis as read: `1 propolis`, `2 propolis`. */
export const propolisWord = (n: number): string => `${n} propolis`;

/** The buildings panel's readout (spec 04, The tended hive): one row per kind held, each with its points, and the propolis (`1 of 3`). */
export function buildingsReadout(state: GameState): { kinds: readonly KindItem[]; propolis: string } {
  const { used, total: budget } = propolis(state);
  return { kinds: kindsHeld(state).map((kind) => ({ kind, propolis: propolisWord(copyPrice(state, kind)) })), propolis: `${used} of ${budget}` };
}

/** Why the site on `cell` waits (spec 04, Seen on the map and in the Inspector): for its ground; null when it would be raised at the next step, or no site is there. A site already holds its points and waits for no honey. */
export const siteWaits = (state: GameState, cell: string): string | null => (state.sites[cell] !== undefined && state.map.cells[cell]?.side !== 'hive' ? 'Waits for its ground' : null);

/** A site's first line in the Inspector: `Site · armoury · 1 propolis`. */
export const siteLine = (kind: BuildingKind): string => `Site · ${kind} · ${propolisWord(propolisOf(kind))}`;
