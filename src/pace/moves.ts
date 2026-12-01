/**
 * What the pace runner's players share: the pieces the allowance still has
 * room for, what a target would take, the Goal's sanctum, and buying signs.
 * Every move acts through `apply`, but buying signs (`buyCheapestAffordable`).
 */
import {
  allowedPlanets,
  apply,
  arcOf,
  arcRules,
  buyCheapest,
  reveal,
  canSwarm,
  GOAL_SANCTUMS,
  jellyGain,
  QUEEN_ITEMS,
  queenCost,
  canTarget,
  cellsWithin,
  divertedInto,
  CATALOGUE,
  hexOf,
  HIVE_RADIUS,
  isFree,
  keyOf,
  remaining,
  remainingSigils,
  VARIETIES,
  type GameState,
  type Hex,
  type SigilKind,
  type Variety,
} from '../engine/engine';
import { gt, gte, ZERO, type Num } from '../engine/num';

/** A glyph variety, or a sigil kind (a Conduit). */
export type Piece = Variety | SigilKind;

export const isSigil = (p: Piece): p is SigilKind => p === 'Conduit';

/**
 * Whether the piece is a source: it emits, or the qliphoth beside it kindle it
 * (Madim, #59). Sigils carry qi but emit none, so they fill a route's gaps like a non-source glyph.
 */
export const isSource = (p: Piece): boolean => !isSigil(p) && (CATALOGUE[p].emits !== undefined || CATALOGUE[p].kindles !== undefined);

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

/** The resistance `cell` has left to absorb; zero for a cell that is not sealed. */
export function resistanceLeft(state: GameState, c: Hex): Num {
  const cell = state.hive.cells[keyOf(c)];
  const resistance = cell?.kind === 'sealed' ? cell.resistance : ZERO;
  return resistance.sub(state.absorbed[keyOf(c)] ?? ZERO);
}

/** Whether two cells are the same cell. */
export const sameCell = (a: Hex, b: Hex): boolean => keyOf(a) === keyOf(b);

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
 * Spends honey on the zodiac by the engine's own auto-buy rule
 * (`buyCheapest`): one level at a time of the open sign whose next level
 * costs least, zodiac order on a tie, until none is affordable. The one move
 * not made through `apply`, since the rule is no action; its reveals are
 * applied as `apply` would.
 */
export const buyCheapestAffordable = (state: GameState): GameState => reveal(buyCheapest(state));

/**
 * Whether the hive is crossing the Abyss (#31): the Supernals sanctum can be
 * targeted and, were it the target, Spirit would divert into it. A swarm
 * would throw away what it has absorbed, so the players hold the hive.
 */
export function holdsTheAbyss(state: GameState): boolean {
  const site = state.hive.sanctums.Supernals;
  if (!site || !canTarget(state, hexOf(site))) return false;
  const cell = hexOf(site);
  return gt(divertedInto({ ...state, hive: { ...state.hive, target: cell } }, cell), 0);
}

/**
 * Swarms through `apply` at the first tending where it can (`canSwarm`) and
 * the hive conquered nothing in the whole cycle since `previous`, the last
 * tending: a stall (#60, Pace runner). A hive with no qliphah left that it
 * may target has stalled already, so it swarms without waiting out a cycle
 * that could conquer nothing (#75). Never at the opening tending, and
 * never with no jelly to gain: a hive that has conquered nothing has not
 * stalled, it has not started (else each new hive, whose first conquest takes
 * more than a cycle, would be swarmed at once for nothing). Never while the
 * hive holds the Abyss (`holdsTheAbyss`, #31): the Goal is to cross it.
 * In an arc with auto-swarm (Rubedo, #62) the engine swarms each hive at the
 * threshold the players set (`setAutoSwarmToLastSwarm`), so only a true
 * stall is swarmed by hand: a whole cycle with nothing conquered, which a
 * hive that will never pay the threshold reaches (#63). #75's shortcut is not
 * taken there, so a hive that has just conquered its last cell is left to
 * auto-swarm. The plain player never stalls a cycle in Rubedo.
 */
export function swarmOnStall(state: GameState, at: number, previous: GameState | null = null): GameState {
  if (!previous || !canSwarm(state) || !gt(jellyGain(state), 0) || holdsTheAbyss(state)) return state;
  const conqueredSince = state.hive.conquered.length !== previous.hive.conquered.length;
  const nothingLeft = !arcRules(arcOf(state)).autoSwarm && !cellsWithin(HIVE_RADIUS).some((c) => canTarget(state, c));
  if (conqueredSince && !nothingLeft) return state;
  return apply(state, { type: 'swarm', at });
}

/**
 * Founds the hive through `apply` when in the bivouac (spec 13, ADR 0010),
 * after the Queen row buys: a swarm the players take stops there, and no
 * focus session can begin until the hive is founded.
 */
export const foundTheHive = (state: GameState, at: number): GameState => (state.bivouac ? apply(state, { type: 'found', at }) : state);

/**
 * Spends royal jelly on the Queen row, in the bivouac, only through `apply`: while any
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
    // Refused (outside the bivouac): nothing more to buy now.
    if (next === s) return s;
    s = next;
  }
}
