/**
 * The strike across edges (spec 02, The tended hive, Each step 4; spec 04,
 * The beeline; ADR 0025): soldiers strike from a
 * held cell into a cell of hers beside it, at most `castes.perEdge` across
 * each edge (a Bael's cap less), each at the warmth of the held cell
 * it stands on. The aim ranks the front's cells, the beeline's next cell
 * first while it is `beeline` and they can reach it; a cell is struck only if the soldiers given it beat its recovery.
 * Soldiers the front has no room for wait. Pure.
 */
import { depthOf, distance, heartOf, neighbours, type Cell } from './map';
import { nextOf } from './beeline';
import { edgeCap } from './demons';
import { byKey, frontOf } from './front';
import { warmthAt, warmthOf, type Warmth } from './warmth';
import type { Shell } from './shells';
import type { Aim, CellLevels } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** One edge into a cell of hers: the held cell the soldiers stand on, its warmth, how many may strike across it and how many do. */
export interface Edge {
  readonly from: string;
  readonly warmth: number;
  readonly may: number;
  readonly soldiers: number;
}

/** A cell of the front as the strike reads it: its edges warmest first, the strike with every edge full, the strike on it now and what it recovers now. */
export interface FrontStrike {
  readonly key: string;
  readonly edges: readonly Edge[];
  readonly full: number;
  readonly strike: number;
  readonly recovery: number;
}

/**
 * The strike now: every cell of the front in the aim's order (the first is
 * the cell the aim points at, `lead`), the soldiers' room across the front's
 * edges, and the soldiers with no room there or no cell they can beat
 * (`waiting`).
 */
export interface StrikePlan {
  readonly front: readonly FrontStrike[];
  readonly lead: string | null;
  readonly room: number;
  readonly waiting: number;
}

/** What the strike reads besides the ground: the warmth over it, the orders' aim and the beeline's cells, each soldier's strike, and each cell's recovery and its hold now. */
export interface StrikeInput {
  readonly warmth: Warmth;
  readonly aim: Aim;
  readonly beeline: readonly string[] | null;
  readonly each: number;
  readonly recovery: (key: string) => number;
  readonly hold: (key: string) => number;
}

/** Each front cell's edges, warmest first (ties by key), none struck yet, and its strike with every edge full. */
function edgesOf(shell: Shell, cells: Cells, warmth: Warmth, front: readonly string[], each: number): { key: string; edges: Edge[]; full: number }[] {
  return front.map((key) => {
    const may = edgeCap(shell, cells, key);
    const edges = neighbours(shell, key)
      .filter((n) => cells[n]?.side === 'hive')
      .map((from) => ({ from, warmth: warmthAt(warmth, from), may, soldiers: 0 }))
      .sort((a, b) => b.warmth - a.warmth || byKey(a.from, b.from));
    return { key, edges, full: edges.reduce((n, e) => n + e.may * e.warmth, 0) * each };
  });
}

/**
 * The aim's order over `front` (spec 04, The tended hive, Orders; ADR
 * 0025): `wide` the cell struck hardest with every edge full, then the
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
 * The strike of `soldiers` on the front of `cells` (spec 02, The tended
 * hive, Each step 4). The front's cells take soldiers in the aim's order,
 * each edge from the warmest, as many as may strike across it; a cell whose
 * soldiers would not beat its recovery is passed over, and they go to the
 * next, unless they would take it outright this second. The soldiers left wait.
 */
export function strikePlan(shell: Shell, cells: Cells, soldiers: number, input: StrikeInput): StrikePlan {
  const order = ranked(shell, cells, edgesOf(shell, cells, input.warmth, frontOf(shell, cells), input.each), input.aim, input.beeline);
  const room = order.reduce((n, c) => n + c.edges.reduce((m, e) => m + e.may, 0), 0);
  let left = soldiers;
  const front = order.map(({ key, edges, full }): FrontStrike => {
    const recovery = input.recovery(key);
    const given: Edge[] = [];
    let n = 0;
    let strike = 0;
    for (const e of edges) {
      const m = Math.min(left - n, e.may);
      if (m < 1) break;
      given.push({ ...e, soldiers: m });
      n += m;
      strike += m * e.warmth * input.each;
    }
    if (!(strike > recovery) && !(strike >= input.hold(key))) return { key, edges, full, strike: 0, recovery };
    left -= n;
    return { key, edges: edges.map((e, i) => given[i] ?? e), full, strike, recovery };
  });
  return { front, lead: order[0]?.key ?? null, room, waiting: left };
}

/** The strike per second on each cell struck in `plan`, in the aim's order. */
export const struckIn = (plan: StrikePlan): Record<string, number> => Object.fromEntries(plan.front.filter((c) => c.strike > 0).map((c) => [c.key, c.strike]));

/** Where the soldiers would strike, as a building's site reads it: the orders' `aim` and the `beeline`'s cells, and the cells' levels the warmth is read at (none built up when absent). */
export interface Sights {
  readonly aim: Aim;
  readonly beeline: readonly string[] | null;
  readonly levels?: CellLevels;
  /** The cells a Focalor chills (`chilledBy`): none when absent. */
  readonly chill?: ReadonlySet<string>;
}

/** The front cells of `cells` in the aim's order (`strikePlan`'s, every edge full): the first is the cell the aim points at. */
export const strikeOrder = (shell: Shell, cells: Cells, { aim, beeline, levels = {}, chill }: Sights): string[] =>
  ranked(shell, cells, edgesOf(shell, cells, warmthOf(shell, cells, levels, chill), frontOf(shell, cells), 1), aim, beeline).map((c) => c.key);
