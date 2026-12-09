/**
 * Buildings (spec 04, Buildings; Placement and sites): what each kind costs,
 * the allowance, the kinds held, when the buildings panel is disclosed and
 * what it reads, and why a site waits. Where a building goes is the
 * player's placement (`placement.ts`); the hive raises sites in `play`. Pure.
 */
import { D, fmt, gte } from './num';
import { shellOf, type Shell } from './shells';
import { allowanceTotal } from './strength';
import { optionsHeld } from './options';
import { TUNING } from './tuning';
import { forbids, vowsNow } from './vows';
import { BUILDING_KINDS, type BuildingKind, type Buildings, type ByKind, type GameState } from './state';

/** The honey a kind costs to stand on `shell`: Lilith's × the shell's prices, rounded to whole honey. */
export const price = (shell: Shell, kind: BuildingKind): number => Math.round(TUNING[kind].price * shell.prices);

/** The allowance points a standing building of `kind` costs. */
export const points = (kind: BuildingKind): number => TUNING[kind].points;

/** The kinds granted from the start (spec 04): comb and fort. Every other is a planet's option (spec 07). */
const BASE_KINDS: readonly BuildingKind[] = ['comb', 'fort'];

/** The building kinds the hive holds now, in the buildings panel's order: comb and fort, and each the planets have granted. */
export const kindsHeld = (state: Pick<GameState, 'planetTime'>): BuildingKind[] => {
  const granted = optionsHeld(state).kinds;
  return BUILDING_KINDS.filter((kind) => BASE_KINDS.includes(kind) || granted.includes(kind));
};

/** The points the standing `buildings` cost in all. Sites cost none until raised. */
export const pointsUsed = (buildings: Buildings): number => Object.values(buildings).reduce((n, kind) => n + points(kind), 0);

/** The allowance (spec 04, Buildings; spec 05; spec 07): the points standing buildings cost, and the budget, its base plus the points bought and the planets' points. */
export const allowance = (state: GameState): { used: number; total: number } => ({ used: pointsUsed(state.buildings), total: allowanceTotal(state) });

/** Whether a building of `kind` would fit the allowance's free points now. */
export const pointsFree = (state: GameState, kind: BuildingKind): boolean => {
  const { used, total: budget } = allowance(state);
  return used + points(kind) <= budget;
};

/** All of a count by kind. */
export const total = (counts: ByKind): number => BUILDING_KINDS.reduce((n, kind) => n + counts[kind], 0);

/**
 * Whether the buildings panel is disclosed (spec 04, Placement and sites):
 * honey reaches the cheapest kind's price, or any building has deployed,
 * stands (Temenos's included) or is marked as a site.
 */
export const showsBuildings = (state: GameState): boolean =>
  gte(state.honey, Math.min(...BUILDING_KINDS.map((kind) => price(shellOf(state), kind)))) ||
  total(state.hive.deployed) > 0 ||
  Object.keys(state.buildings).length > 0 ||
  Object.keys(state.sites).length > 0;

/** One kind as the buildings panel reads it: `comb · 150 honey · 1 point`, and whether a vow forbids it (Unwalled's fort). */
export interface KindItem {
  readonly kind: BuildingKind;
  readonly price: string;
  readonly points: string;
  readonly forbidden: boolean;
}

/** A count of points as read: `1 point`, `2 points`. */
const pointsWord = (n: number): string => (n === 1 ? '1 point' : `${n} points`);

/**
 * The buildings panel's readout (spec 04, Placement and sites): one row per
 * kind held, each with its price and points, and the allowance (`1 of 3`),
 * the planets' points apart once there are any (`4 of 6 · 2 from planets`,
 * spec 07 story 44).
 */
export function buildingsReadout(state: GameState): { kinds: readonly KindItem[]; allowance: string } {
  const { used, total: budget } = allowance(state);
  const vows = vowsNow(state);
  const kinds = kindsHeld(state).map((kind) => ({ kind, price: `${price(shellOf(state), kind)} honey`, points: pointsWord(points(kind)), forbidden: forbids(vows, kind) }));
  const planets = optionsHeld(state).allowance;
  return { kinds, allowance: planets > 0 ? `${used} of ${budget} · ${planets} from planets` : `${used} of ${budget}` };
}

/**
 * Why the site on `cell` waits (spec 04, Seen on the map and in the
 * Inspector), the first that holds: its ground, the honey (`220 of 400`), or
 * the points (`3 of 3 used`); null when it would be raised at the next step,
 * or no site is there.
 */
export function siteWaits(state: GameState, cell: string): string | null {
  const kind = state.sites[cell];
  if (kind === undefined) return null;
  if (state.map.cells[cell]?.side !== 'hive') return 'Waits for its ground';
  const cost = price(shellOf(state), kind);
  if (!gte(state.honey, cost)) return `Waits for honey · ${fmt(state.honey)} of ${fmt(D(cost))}`;
  if (!pointsFree(state, kind)) {
    const { used, total: budget } = allowance(state);
    return `Waits for points · ${used} of ${budget} used`;
  }
  return null;
}

/** A site's first line in the Inspector: `Site · fort · 400 honey · 2 points`. */
export const siteLine = (state: GameState, kind: BuildingKind): string => `Site · ${kind} · ${fmt(D(price(shellOf(state), kind)))} honey · ${pointsWord(points(kind))}`;
