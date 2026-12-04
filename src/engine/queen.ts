/**
 * The Queen row (06-albedo.md, Royal jelly and the Queen row): permanent
 * items bought with royal jelly, a level at a time, kept across every
 * swarm. The catalogue and the queries over a state's Queen levels. Pure.
 */
import { add, gte, lte, mul, pow, sub, ZERO, type Num } from './num';
import { TUNING } from './catalogue';
import type { Allowance, Planet } from './hive';
import type { GameState, QueenItem, QueenLevels, VowId } from './state';

export interface QueenItemInfo {
  readonly item: QueenItem;
  /** The row's and the Inspector's name for it. */
  readonly label: string;
}

/** The five items, in the row's order. */
export const QUEEN_ITEMS: readonly QueenItemInfo[] = [
  { item: 'startingHoney', label: 'Starting honey' },
  { item: 'multiplier', label: 'Honey multiplier' },
  { item: 'conquest', label: 'Conquest multiplier' },
  { item: 'conduit', label: 'Conduit' },
  { item: 'kit', label: 'Starting kit' },
];

/** Whether `x` names one of the Queen row's items. */
export const isQueenItem = (x: unknown): x is QueenItem => QUEEN_ITEMS.some((q) => q.item === x);

type Judged = Pick<GameState, 'queen'>;

const levelOf = (queen: QueenLevels, item: QueenItem): number => queen[item] ?? 0;

/** The cost in royal jelly of `item`'s next level, base × growth^level, or null at its cap. */
export function queenCost(state: Judged, item: QueenItem): Num | null {
  const { base, growth, cap } = TUNING.queen[item];
  const level = levelOf(state.queen, item);
  if (cap !== null && level >= cap) return null;
  return mul(base, pow(growth, level));
}

/**
 * How many levels of `item` royal jelly covers now, bought from its current
 * level up to its cap, and the jelly left after them, paid one level at a
 * time just as +1 buys would: jelly exactly equal to the total of k levels
 * buys k, and what is left is below the next level's cost.
 */
function affordLevels(state: Pick<GameState, 'queen' | 'royalJelly'>, item: QueenItem): { count: number; left: Num } {
  let count = 0;
  let left = state.royalJelly;
  for (;;) {
    const next = queenCost({ queen: { ...state.queen, [item]: levelOf(state.queen, item) + count } }, item);
    // The last guard stops a cost too small to change jelly at all.
    if (!next || !lte(next, left) || sub(left, next).eq(left)) return { count, left };
    count += 1;
    left = sub(left, next);
  }
}

/** How many levels of `item` royal jelly covers now, and their total cost; zero levels, costing zero, at its cap. */
export function queenMaxBuy(state: Pick<GameState, 'queen' | 'royalJelly'>, item: QueenItem): { count: number; cost: Num } {
  const { count, left } = affordLevels(state, item);
  return { count, cost: sub(state.royalJelly, left) };
}

/**
 * What `item` does at the levels held: starting honey's honey, the honey
 * multiplier's factor at the Heart, the conquest multiplier's factor on
 * diverted qi, the permanent Conduit allowance, or the starting kit's ring-1
 * cells.
 */
export function queenEffect(queen: QueenLevels, item: QueenItem): Num {
  const level = levelOf(queen, item);
  switch (item) {
    case 'startingHoney':
      return mul(TUNING.queen.startingHoney.honey, level * level);
    case 'multiplier':
      return add(ZERO, queenMultiplier(queen));
    case 'conquest':
      return add(ZERO, queenConquest(queen));
    case 'conduit':
    case 'kit':
      return add(ZERO, level);
  }
}

/**
 * The Conduit allowance every hive has (spec 13, The Conduit stays): one for
 * good once ☿ is unsealed, plus the Queen row's Conduit level, plus the Wards
 * vow's reward while it acts in the hive (`rewards`, spec 17, #197).
 */
export const conduitAllowance = (unsealed: readonly Planet[], queen: QueenLevels, rewards: readonly VowId[] = []): number =>
  (unsealed.includes('Mercury') ? 1 : 0) + levelOf(queen, 'conduit') + (rewards.includes('Wards') ? TUNING.vows.Wards.conduit : 0);

/** `allowance` with its Conduits set to `conduitAllowance`; the very same allowance when that is none. */
export function withConduit(allowance: Allowance, unsealed: readonly Planet[], queen: QueenLevels, rewards: readonly VowId[] = []): Allowance {
  const conduit = conduitAllowance(unsealed, queen, rewards);
  if (conduit === 0) return allowance;
  return { ...allowance, sigils: { ...allowance.sigils, Conduit: conduit } };
}

/** A stepped multiplier item's factor, ×(1 + step × L): ×1 with none bought. */
const steppedFactor = (queen: QueenLevels, item: 'multiplier' | 'conquest'): number => 1 + TUNING.queen[item].step * levelOf(queen, item);

/** The honey multiplier at the Heart, ×(1 + step × L): ×1 with none bought. */
export const queenMultiplier = (queen: QueenLevels): number => steppedFactor(queen, 'multiplier');

/** The Queen row's conquest multiplier: how many times diverted qi counts against resistance, ×(1 + step × L), ×1 with none bought. */
export const queenConquest = (queen: QueenLevels): number => steppedFactor(queen, 'conquest');

/**
 * The item whose next level costs least, the row's order on a tie, passing
 * over any at its cap, if royal jelly covers that level; otherwise null.
 */
export function cheapestQueenItem(state: Pick<GameState, 'queen' | 'royalJelly'>): QueenItem | null {
  let best: { item: QueenItem; cost: Num } | null = null;
  for (const { item } of QUEEN_ITEMS) {
    const cost = queenCost(state, item);
    // Strictly less replaces, so a tie keeps the earlier item in the row.
    if (cost && (!best || cost.lt(best.cost))) best = { item, cost };
  }
  return best && gte(state.royalJelly, best.cost) ? best.item : null;
}

/**
 * Spends royal jelly on the Queen row by `buy`: one level at a time of the
 * cheapest affordable item (`cheapestQueenItem`) until none is, or until `buy`
 * refuses (returns the very same state). The one loop auto-swarm and the pace
 * players' `buy-queen-cheapest` move share, each with its own way to buy.
 */
export function spendOnCheapestQueen(state: GameState, buy: (state: GameState, item: QueenItem) => GameState): GameState {
  let s = state;
  for (let item = cheapestQueenItem(s); item; item = cheapestQueenItem(s)) {
    const next = buy(s, item);
    if (next === s) return s;
    s = next;
  }
  return s;
}

/**
 * Auto-swarm's spending in the bivouac (spec 13): `spendOnCheapestQueen` with
 * `buyQueen`. The very same state outside the bivouac or when nothing is affordable.
 */
export const buyQueenCheapest = (state: GameState): GameState => spendOnCheapestQueen(state, buyQueen);

/** Whether a level of `item` may be bought now: in the bivouac, with royal jelly for its next level. */
export function queenBuyable(state: GameState, item: QueenItem): boolean {
  const cost = queenCost(state, item);
  return state.bivouac && !!cost && gte(state.royalJelly, cost);
}

/**
 * Buys one level of `item`, spending exactly its cost, or with `max` as many
 * as royal jelly covers (`queenMaxBuy`). Bought in the bivouac only (ADR
 * 0010), where founding the hive applies it: refused outside it, at the cap,
 * or when jelly is short of the next level, when the very same state comes back.
 */
export function buyQueen(state: GameState, item: QueenItem, max = false): GameState {
  const cost = queenCost(state, item);
  if (!cost || !queenBuyable(state, item)) return state;
  const bought = max ? affordLevels(state, item) : { count: 1, left: sub(state.royalJelly, cost) };
  return { ...state, royalJelly: bought.left, queen: { ...state.queen, [item]: levelOf(state.queen, item) + bought.count } };
}
