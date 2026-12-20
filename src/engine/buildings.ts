/**
 * Buildings (spec 04, The tended hive, Building kinds; The allowance,
 * placement and sites): the points each kind costs, the allowance, the kinds
 * held, each building's level and the room the levels give, when the
 * buildings panel is disclosed and what it reads, and why a site waits.
 * Where a building goes is the player's placement (`placement.ts`); the hive
 * raises sites in `play`. Pure.
 */
import { allowanceTotal } from './strength';
import { optionsHeld } from './options';
import { TUNING } from './tuning';
import { shellOf } from './shells';
import { BUILDING_KINDS, type BuildingKind, type BuildingLevels, type Buildings, type ByKind, type GameState } from './state';

/** The allowance points a building or site of `kind` holds. */
export const points = (kind: BuildingKind): number => TUNING[kind].points;

/** The highest level a building of `kind` is built up to. */
export const topLevel = (kind: BuildingKind): number => TUNING[kind].levels;

/** The kinds granted from the first tending (spec 04, The tended hive): nursery, lodge, armoury and chandlery. The comb is a deposit's own, not a building (spec 04, Combs and propolis); the nectary is ♀'s option (spec 07). */
const BASE_KINDS: readonly BuildingKind[] = ['nursery', 'lodge', 'armoury', 'chandlery'];

/** The building kinds the hive holds now, in the buildings panel's order: the four from the first tending (the chandlery only on a shell that sends husks, spec 04, Not settled: Disclosure), and each the planets have granted. */
export const kindsHeld = (state: Pick<GameState, 'planetTime' | 'ladder' | 'map'>): BuildingKind[] => {
  const granted = optionsHeld(state).kinds;
  const walled = shellOf(state).husks !== null;
  return BUILDING_KINDS.filter((kind) => (BASE_KINDS.includes(kind) && (walled || kind !== 'chandlery')) || granted.includes(kind));
};

/** The points the `buildings` standing and the `sites` marked hold in all: a site holds its points from the moment it is placed. */
export const pointsUsed = (buildings: Buildings, sites: Buildings = {}): number =>
  [...Object.values(buildings), ...Object.values(sites)].reduce((n, kind) => n + points(kind), 0);

/** The allowance (spec 04, The tended hive; spec 05; spec 07): the points buildings and sites hold, and the budget, its base plus the points bought and the planets' points. */
export const allowance = (state: GameState): { used: number; total: number } => ({ used: pointsUsed(state.buildings, state.sites), total: allowanceTotal(state) });

/** Whether a building of `kind` would fit the allowance's free points now. */
export const pointsFree = (state: GameState, kind: BuildingKind): boolean => {
  const { used, total: budget } = allowance(state);
  return used + points(kind) <= budget;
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
 * settled: Disclosure): a point of the allowance is free to place, or any
 * building has deployed, stands or is marked as a site.
 */
export const showsBuildings = (state: GameState): boolean => {
  const { used, total: budget } = allowance(state);
  return used < budget || total(state.hive.deployed) > 0 || Object.keys(state.buildings).length > 0 || Object.keys(state.sites).length > 0;
};

/** One kind as the buildings panel reads it: `nursery · 1 point`. */
export interface KindItem {
  readonly kind: BuildingKind;
  readonly points: string;
}

/** A count of points as read: `1 point`, `2 points`. */
export const pointsWord = (n: number): string => (n === 1 ? '1 point' : `${n} points`);

/**
 * The buildings panel's readout (spec 04, The tended hive): one row per kind
 * held, each with its points, and the allowance (`1 of 3`), the planets'
 * points apart once there are any (`4 of 6 · 2 from planets`, spec 07
 * story 44).
 */
export function buildingsReadout(state: GameState): { kinds: readonly KindItem[]; allowance: string } {
  const { used, total: budget } = allowance(state);
  const kinds = kindsHeld(state).map((kind) => ({ kind, points: pointsWord(points(kind)) }));
  const planets = optionsHeld(state).allowance;
  return { kinds, allowance: planets > 0 ? `${used} of ${budget} · ${planets} from planets` : `${used} of ${budget}` };
}

/**
 * Why the site on `cell` waits (spec 04, Seen on the map and in the
 * Inspector): for its ground; null when it would be raised at the next step,
 * or no site is there. A site already holds its points and waits for no honey.
 */
export function siteWaits(state: GameState, cell: string): string | null {
  if (state.sites[cell] === undefined) return null;
  return state.map.cells[cell]?.side === 'hive' ? null : 'Waits for its ground';
}

/** A site's first line in the Inspector: `Site · armoury · 1 point`. */
export const siteLine = (kind: BuildingKind): string => `Site · ${kind} · ${pointsWord(points(kind))}`;
