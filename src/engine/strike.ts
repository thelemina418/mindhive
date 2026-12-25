/**
 * The strike across edges (spec 09, Bees, Places; The two arms; spec 04, The
 * beeline; ADR 0025): soldiers strike from a held cell into a cell of hers
 * beside it, each at what that held cell's level gives. An edge has places
 * for so many (`edgePlaces`); the soldiers past them crowd it. The aim ranks
 * the front's cells, the beeline's next cell first while it is `beeline` and
 * they can reach it. The soldiers fill the places of the first cells they
 * beat, and those left over crowd the first cell they beat together. Pure.
 */
import { depthOf, distance, heartOf, neighbours, type Cell } from './map';
import { nextOf } from './beeline';
import { edgePlaces } from './demons';
import { byKey, frontOf } from './front';
import { cellGives, countedOn, type Counted } from './cell-levels';
import { crowdOn, worksAs } from './places';
import type { Shell } from './shells';
import type { Aim, CellLevels } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** One edge into a cell of hers: the held cell the soldiers stand on, what its level multiplies their strike by, how many strike in full across it (`places`) and how many do, those crowding it among them. */
export interface Edge {
  readonly from: string;
  readonly gives: number;
  readonly places: number;
  readonly soldiers: number;
}

/** A cell of the front as the strike reads it: its edges the strongest first, the strike with every place taken, the strike on it now and what it recovers now. */
export interface FrontStrike {
  readonly key: string;
  readonly edges: readonly Edge[];
  readonly full: number;
  readonly strike: number;
  readonly recovery: number;
}

/**
 * The strike now: every cell of the front in the aim's order (the first is
 * the cell the aim points at, `lead`), the soldiers' places along the
 * front's edges, and the soldiers no cell of it falls to, who wait at the
 * Heart (`waiting`).
 */
export interface StrikePlan {
  readonly front: readonly FrontStrike[];
  readonly lead: string | null;
  readonly places: number;
  readonly waiting: number;
}

/** What the strike reads besides the ground: the level each cell counts as, the orders' aim and the beeline's cells, each soldier's strike, and each cell's recovery and its hold now. */
export interface StrikeInput {
  readonly counted: Counted;
  readonly aim: Aim;
  readonly beeline: readonly string[] | null;
  readonly each: number;
  readonly recovery: (key: string) => number;
  readonly hold: (key: string) => number;
}

/** The strike of `soldiers` across `edges`, each soldier `each` × what its cell's level gives: the places first, the strongest edge's first, then the rest crowding every edge evenly. With the soldiers at each edge. */
function across(edges: readonly Edge[], soldiers: number, each: number): { edges: Edge[]; strike: number } {
  let left = soldiers;
  const full = edges.map((e) => {
    const n = Math.min(left, e.places);
    left -= n;
    return n;
  });
  const stood = edges.map((e, i): Edge => ({ ...e, soldiers: full[i]! + crowdOn(left, edges.length, i) }));
  return { edges: stood, strike: stood.reduce((n, e) => n + worksAs(e.soldiers, e.places) * e.gives, 0) * each };
}

/** A cell of the front before the soldiers are sent: its edges, none struck yet, and its strike with every place taken. */
type FrontCell = Omit<FrontStrike, 'strike' | 'recovery'>;

/** Each front cell's edges, the strongest first (ties by key), none struck yet, and its strike with every place taken. */
function edgesOf(shell: Shell, cells: Cells, counted: Counted, front: readonly string[], each: number): FrontCell[] {
  return front.map((key) => {
    const places = edgePlaces(shell, cells, key);
    const edges = neighbours(shell, key)
      .filter((n) => cells[n]?.side === 'hive')
      .map((from) => ({ from, gives: cellGives(counted(from)), places, soldiers: 0 }))
      .sort((a, b) => b.gives - a.gives || byKey(a.from, b.from));
    return { key, edges, full: edges.reduce((n, e) => n + e.places * e.gives, 0) * each };
  });
}

/**
 * The aim's order over `front` (spec 04, Orders; ADR
 * 0025): `wide` the cell struck hardest with every place taken, then the
 * shallowest; `heart` the nearest her heart, then the hardest struck;
 * `deposits` (as written, not played) the nearest a deposit of hers less
 * its yield ÷ 4, then as `wide`; `beeline` the beeline's next cell (the
 * first of its cells the hive doesn't hold) first when it is on the front,
 * then as `wide`, and `wide` alone when the soldiers can't reach it or there
 * is none (spec 04, The beeline). Under the other three the beeline has no
 * effect. Every distance is along the ground; ties by key.
 */
function ranked<C extends { key: string; full: number }>(shell: Shell, cells: Cells, front: readonly C[], aim: Aim, beeline: readonly string[] | null): C[] {
  const wide = (a: C, b: C): number => b.full - a.full || depthOf(shell, a.key) - depthOf(shell, b.key);
  const heart = heartOf(shell);
  const deposits = Object.entries(cells).filter(([, c]) => c.side === 'shell' && c.yield > 1);
  const toDeposit = (key: string): number => (deposits.length === 0 ? depthOf(shell, key) : Math.min(...deposits.map(([at, c]) => distance(shell, key, at) - c.yield / 4)));
  const by: (a: C, b: C) => number =
    aim === 'heart' ? (a, b) => distance(shell, a.key, heart) - distance(shell, b.key, heart) || b.full - a.full : aim === 'deposits' ? (a, b) => toDeposit(a.key) - toDeposit(b.key) || wide(a, b) : wide;
  const next = aim === 'beeline' ? nextOf(cells, beeline) : null;
  const pull = (key: string): number => (key === next ? 0 : 1);
  return [...front].sort((a, b) => pull(a.key) - pull(b.key) || by(a, b) || byKey(a.key, b.key));
}

/**
 * The strike of `soldiers` on the front of `cells` (spec 09, Where they go).
 * In the aim's order each cell of the front has its places filled, the
 * strongest edge's first, if the soldiers there beat its recovery or take it
 * outright this second; a cell they don't is passed over. Those left over,
 * the places all taken or none of theirs to fill, go together to the first
 * cell of the order they beat with whoever stands there, crowding its edges.
 * They wait only when there is none.
 */
export const strikePlan = (shell: Shell, cells: Cells, soldiers: number, input: StrikeInput): StrikePlan => sentOver(sighted(shell, cells, input), soldiers, input);

/** The front's cells as the aim ranks them, with their edges: all of a strike but where the soldiers stand, so a play that trains soldiers every second ranks them only when the ground, a level or the strike of each changes. */
export const sighted = (shell: Shell, cells: Cells, input: StrikeInput): readonly FrontCell[] =>
  ranked(shell, cells, edgesOf(shell, cells, input.counted, frontOf(shell, cells), input.each), input.aim, input.beeline);

/** `strikePlan`, the front ranked already (`sighted`). */
export function sentOver(order: readonly FrontCell[], soldiers: number, input: Pick<StrikeInput, 'each' | 'recovery' | 'hold'>): StrikePlan {
  const placesAt = order.map((c) => c.edges.reduce((n, e) => n + e.places, 0));
  const beats = (key: string, strike: number): boolean => strike > input.recovery(key) || strike >= input.hold(key);
  let left = soldiers;
  const sent = order.map(({ key, edges }, i): number => {
    const n = Math.min(left, placesAt[i]!);
    if (n < 1 || !beats(key, across(edges, n, input.each).strike)) return 0;
    left -= n;
    return n;
  });
  if (left > 0) {
    const i = order.findIndex(({ key, edges }, at) => beats(key, across(edges, sent[at]! + left, input.each).strike));
    if (i >= 0) {
      sent[i]! += left;
      left = 0;
    }
  }
  const front = order.map(({ key, edges, full }, i): FrontStrike => ({ key, full, recovery: input.recovery(key), ...across(edges, sent[i]!, input.each) }));
  return { front, lead: order[0]?.key ?? null, places: placesAt.reduce((n, p) => n + p, 0), waiting: left };
}

/** The strike per second on each cell struck in `plan`, in the aim's order. */
export const struckIn = (plan: StrikePlan): Record<string, number> => Object.fromEntries(plan.front.filter((c) => c.strike > 0).map((c) => [c.key, c.strike]));

/** Where the soldiers would strike, as the pointing reads it: the orders' `aim` and the `beeline`'s cells, and the cells' levels the soldiers strike at (none raised when absent). */
export interface Sights {
  readonly aim: Aim;
  readonly beeline: readonly string[] | null;
  readonly levels?: CellLevels;
}

/** The front cells of `cells` in the aim's order (`strikePlan`'s, every place taken): the first is the cell the aim points at. */
export const strikeOrder = (shell: Shell, cells: Cells, { aim, beeline, levels = {} }: Sights): string[] =>
  ranked(shell, cells, edgesOf(shell, cells, countedOn(shell, cells, levels), frontOf(shell, cells), 1), aim, beeline).map((c) => c.key);
