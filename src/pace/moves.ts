/**
 * What the pace runner's players share: the pieces the allowance still has
 * room for, what a target would take, the Goal's sanctum, and buying signs.
 * Every move acts only through `apply`.
 */
import {
  allowedPlanets,
  apply,
  canSwarm,
  jellyGain,
  QUEEN_ITEMS,
  queenCost,
  canTarget,
  cellsWithin,
  CATALOGUE,
  hexOf,
  hiveRates,
  HIVE_RADIUS,
  isFree,
  keyOf,
  remaining,
  remainingSigils,
  signAffordable,
  signCost,
  signOpen,
  SIGNS,
  VARIETIES,
  type GameState,
  type Hex,
  type Planet,
  type SigilKind,
  type Sign,
  type Variety,
} from '../engine/engine';
import { gt, gte, ZERO, type Num } from '../engine/num';

/** A glyph variety, or a sigil kind (a Conduit). */
export type Piece = Variety | SigilKind;

export const isSigil = (p: Piece): p is SigilKind => p === 'Conduit';

/** Sigils carry qi but emit none, so they fill a route's gaps like a non-source glyph. */
export const isSource = (p: Piece): boolean => !isSigil(p) && CATALOGUE[p].emits !== undefined;

/** What the allowance still has room for: one entry per unplaced glyph, then per unplaced sigil. */
export function unplaced(state: GameState): Piece[] {
  const out: Piece[] = [];
  for (const planet of allowedPlanets(state)) {
    const variety = VARIETIES[planet]?.[0];
    if (variety) for (let n = remaining(state, planet); n > 0; n--) out.push(variety);
  }
  for (const sigil of Object.keys(state.hive.allowance.sigils) as SigilKind[]) {
    for (let n = remainingSigils(state, sigil); n > 0; n--) out.push(sigil);
  }
  return out;
}

/** Places `piece` on `cell` through `apply`: a glyph with `place`, a sigil with `placeSigil`. */
export const put = (state: GameState, piece: Piece, cell: Hex, at: number): GameState =>
  apply(state, isSigil(piece) ? { type: 'placeSigil', sigil: piece, cell, at } : { type: 'place', variety: piece, cell, at });

/** The free open cells, in `cellsWithin` order. */
export const freeCells = (state: GameState): Hex[] => cellsWithin(HIVE_RADIUS).filter((c) => isFree(state.hive, c));

/** The qi/s the hive diverts into `cell` in flow, were it the target. */
export const divertedInto = (state: GameState, cell: Hex): Num => hiveRates(state, 'flow').diversion[keyOf(cell)] ?? ZERO;

/** The resistance `cell` has left to absorb; zero for a cell that is not sealed. */
export function resistanceLeft(state: GameState, c: Hex): Num {
  const cell = state.hive.cells[keyOf(c)];
  const resistance = cell?.kind === 'sealed' ? cell.resistance : ZERO;
  return resistance.sub(state.absorbed[keyOf(c)] ?? ZERO);
}

/** Whether two cells are the same cell. */
export const sameCell = (a: Hex, b: Hex): boolean => keyOf(a) === keyOf(b);

/**
 * The sanctums in the order the Goal lines name them: Nigredo's ☿ and ♀
 * (GOALS.Nigredo), then Albedo's ♂, ♃ and ♄ (GOALS.Albedo).
 */
const GOAL_SANCTUMS: readonly Planet[] = ['Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn'];

/**
 * The cell of the sanctum the Goal names, or leads toward: the first on the
 * line whose planet is still sealed, ☿'s, then ♀'s, ♂'s, ♃'s and ♄'s. Before
 * the Goal reaches it (Place Sol, Conquer the shell) it is still that one.
 * Null when this hive has no such sanctum (♄'s before ♂ and ♃ are both
 * unsealed). ♄'s cannot be targeted, so it only steers targeting toward it.
 */
export function goalSanctum(state: GameState): Hex | null {
  const planet = GOAL_SANCTUMS.find((p) => !state.unsealed.includes(p));
  const entry = Object.entries(state.hive.cells).find(([, c]) => c.kind === 'sealed' && c.sanctum === planet);
  return planet && entry ? hexOf(entry[0]) : null;
}

/**
 * The players' shared first targeting step: when the sanctum the Goal names
 * can be targeted and is not already the target, the layout `layoutFor`
 * finds that diverts into it, targeted. Null when there is no such sanctum,
 * it is already the target, or `layoutFor` finds none, so the player goes on
 * to its own choice.
 */
export function targetGoalSanctumFirst(
  state: GameState,
  layoutFor: (state: GameState, cell: Hex) => GameState | null,
): GameState | null {
  const sanctum = goalSanctum(state);
  const current = state.hive.target;
  if (!sanctum || !canTarget(state, sanctum) || (current && sameCell(current, sanctum))) return null;
  return layoutFor(state, sanctum);
}

/**
 * The open signs, cheapest next level first (zodiac order on a tie, as
 * Array.sort is stable), each with that cost; a sign with no cost is left out.
 */
export function cheapestOpenSigns(state: GameState): { sign: Sign; cost: Num }[] {
  return SIGNS.filter((s) => signOpen(state, s.name))
    .map((s) => ({ sign: s.name, cost: signCost(state, s.name) }))
    .filter((c): c is { sign: Sign; cost: Num } => c.cost !== null)
    .sort((a, b) => a.cost.cmp(b.cost));
}

/**
 * Spends honey on the zodiac, only through `apply`: while any open sign is
 * affordable, buys one level of the one whose next level costs least, zodiac
 * order on a tie.
 */
export function buyCheapestAffordable(state: GameState, at: number): GameState {
  let s = state;
  for (;;) {
    const cheapest = cheapestOpenSigns(s)[0];
    if (!cheapest || !signAffordable(s, cheapest.sign)) return s;
    const next = apply(s, { type: 'buySign', sign: cheapest.sign, max: false, at });
    // Refused (outside tending, or an honesty report owed): nothing more to buy now.
    if (next === s) return s;
    s = next;
  }
}

/**
 * Swarms through `apply` at the first tending where it can (`canSwarm`) and
 * the hive conquered nothing in the whole cycle since `previous`, the last
 * tending: a stall (#60, Pace runner). Never at the opening tending, and
 * never with no jelly to gain: a hive that has conquered nothing has not
 * stalled, it has not started (else each new hive, whose first conquest takes
 * more than a cycle, would be swarmed at once for nothing).
 */
export function swarmOnStall(state: GameState, at: number, previous: GameState | null = null): GameState {
  if (!previous || !canSwarm(state) || !gt(jellyGain(state), 0)) return state;
  if (state.hive.conquered.length !== previous.hive.conquered.length) return state;
  return apply(state, { type: 'swarm', at });
}

/**
 * Spends royal jelly on the Queen row, only through `apply`: while any
 * item's next level is affordable, buys one level of the one whose next
 * level costs least, the row's order on a tie (#60, Pace runner: as it buys
 * signs). An item at its cap is passed over.
 */
export function buyQueenCheapest(state: GameState, at: number): GameState {
  let s = state;
  for (;;) {
    const cheapest = QUEEN_ITEMS.map(({ item }) => ({ item, cost: queenCost(s, item) }))
      .filter((c): c is { item: (typeof c)['item']; cost: Num } => c.cost !== null)
      .sort((a, b) => a.cost.cmp(b.cost))[0];
    if (!cheapest || !gte(s.royalJelly, cheapest.cost)) return s;
    const next = apply(s, { type: 'buyQueen', item: cheapest.item, max: false, at });
    // Refused (outside tending, or an honesty report owed): nothing more to buy now.
    if (next === s) return s;
    s = next;
  }
}
