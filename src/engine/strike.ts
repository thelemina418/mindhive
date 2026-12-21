/**
 * The strike across edges (spec 02, The tended hive, Each step 4; spec 04,
 * The beeline; ADR 0025): soldiers strike from a
 * held cell into a cell of hers beside it, at most `castes.perEdge` across
 * each edge (a Bael's cap less), each at the warmth of the held cell
 * it stands on, and the champions' soldiers more beside where they stand
 * (#342). The aim ranks the front's cells, the beeline's next cell
 * first while it is `beeline` and they can reach it; a cell is struck only if the soldiers given it beat its recovery.
 * Soldiers the front has no room for harry the cell the aim points at.
 * Pure.
 */
import { depthOf, distance, heartOf, neighbours, type Cell } from './map';
import { nextOf } from './beeline';
import { edgeCap } from './demons';
import { byKey, frontOf } from './front';
import { TUNING } from './tuning';
import { warmthAt, warmthOf, type Glow, type Warmth } from './warmth';
import type { Shell } from './shells';
import type { Aim, CellLevels } from './state';

type Cells = Readonly<Record<string, Cell>>;

/** One edge into a cell of hers: the held cell the soldiers stand on, its warmth (× ♂'s talismans there, as each soldier strikes by it), how many may strike across it and how many do. */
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
 * the cell the aim points at, `lead`), the soldiers' room across the
 * front's edges, the soldiers past it who harry the lead (`harriers`), the
 * share of its recovery they take (`cut`), and the soldiers with room and no
 * cell they can beat (`waiting`).
 */
export interface StrikePlan {
  readonly front: readonly FrontStrike[];
  readonly lead: string | null;
  readonly room: number;
  readonly harriers: number;
  readonly cut: number;
  readonly waiting: number;
}

/** The soldiers more than its cap that may strike across the edge from the held cell `from` into her cell `into`. */
export type EdgeExtra = (into: string, from: string) => number;

/** What the strike reads besides the ground: the warmth over it, the orders' aim and the beeline's cells, each soldier's strike, each cell's recovery before harrying and its hold now, and the extra soldiers' room on the edges once the lead is known (the champions', `championsAt`; none when absent). */
export interface StrikeInput {
  readonly warmth: Warmth;
  readonly aim: Aim;
  readonly beeline: readonly string[] | null;
  readonly each: number;
  /** What each soldier's strike from a held cell is × (♂'s talismans there, spec 07): 1 everywhere when absent. */
  readonly harder?: (from: string) => number;
  readonly recovery: (key: string) => number;
  readonly hold: (key: string) => number;
  readonly extra?: (lead: string | null) => EdgeExtra;
  /** Where ♂'s 2-point and 3-point talismans reach (spec 07, #428, #433): none when absent. */
  readonly reach?: Reach;
}

/** Where ♂'s rules reach: the held cells whose soldiers strike her cells two away (`far`, its 2-point talismans' areas), and the held cells across whose edges no cap holds (`open`, its 3-point one's cell). */
export interface Reach {
  readonly far: ReadonlySet<string>;
  readonly open: ReadonlySet<string>;
  /** The soldiers Fortitudo adds across every edge (spec 06, The spheres' virtues): none when absent. */
  readonly edge?: number;
}

/** No reach past the edges. */
export const NO_REACH: Reach = { far: new Set(), open: new Set() };

/** The cells two away from `key`: beside a cell beside it, and neither it nor beside it. */
function twoAway(shell: Shell, key: string): string[] {
  const near = new Set([key, ...neighbours(shell, key)]);
  return [...new Set(neighbours(shell, key).flatMap((n) => neighbours(shell, n)))].filter((k) => !near.has(k));
}

/** The held cells soldiers strike her cell `key` from: those beside it, and the cells of `far` two away. */
export function strikersOf(shell: Shell, cells: Cells, key: string, far: ReadonlySet<string> = NO_REACH.far): string[] {
  const beside = neighbours(shell, key).filter((n) => cells[n]?.side === 'hive');
  return far.size === 0 ? beside : [...beside, ...twoAway(shell, key).filter((n) => far.has(n) && cells[n]?.side === 'hive')];
}

/** The front as soldiers strike it: her cells beside held ground (`frontOf`), then by key those two away from a held cell of `far` (♂'s 2-point talismans, spec 07, #428). */
export function struckFront(shell: Shell, cells: Cells, far: ReadonlySet<string> = NO_REACH.far): string[] {
  const front = frontOf(shell, cells);
  if (far.size === 0) return front;
  const near = new Set(front);
  const out = new Set<string>();
  for (const k of far) if (cells[k]?.side === 'hive') for (const n of twoAway(shell, k)) if (cells[n]?.side === 'shell' && !near.has(n)) out.add(n);
  return [...front, ...[...out].sort(byKey)];
}

/** Each front cell's edges (from each cell `strikersOf` gives), warmest first (ties by key), none struck yet, and its strike with every edge full. */
function edgesOf(shell: Shell, cells: Cells, warmth: Warmth, front: readonly string[], each: number, harder: (from: string) => number = () => 1, far?: ReadonlySet<string>, more = 0): { key: string; edges: Edge[]; full: number }[] {
  return front.map((key) => {
    const may = edgeCap(shell, cells, key, more);
    const edges = strikersOf(shell, cells, key, far)
      .map((from) => ({ from, warmth: warmthAt(warmth, from) * harder(from), may, soldiers: 0 }))
      .sort((a, b) => b.warmth - a.warmth || byKey(a.from, b.from));
    return { key, edges, full: edges.reduce((n, e) => n + e.may * e.warmth, 0) * each };
  });
}

/** `cell` with the `extra` soldiers' room on each of its edges: its order in the aim is kept, read before. */
function widened<C extends { key: string; edges: Edge[]; full: number }>(cell: C, extra: EdgeExtra, each: number): C {
  const edges = cell.edges.map((e) => ({ ...e, may: e.may + extra(cell.key, e.from) }));
  return { ...cell, edges, full: edges.reduce((n, e) => n + e.may * e.warmth, 0) * each };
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
 * next, unless they would take it outright this second. Soldiers past the front's room harry the lead: it recovers
 * `strike.harry` slower for each, at most `strike.harried` slower. The
 * aim's order is read before the `extra` room is added, so the lead it
 * hangs on stays the cell the aim points at.
 */
export function strikePlan(shell: Shell, cells: Cells, soldiers: number, input: StrikeInput): StrikePlan {
  const { far, open, edge = 0 } = input.reach ?? NO_REACH;
  const base = ranked(shell, cells, edgesOf(shell, cells, input.warmth, struckFront(shell, cells, far), input.each, input.harder, far, edge), input.aim, input.beeline);
  const lead = base[0]?.key ?? null;
  const champions = input.extra?.(lead);
  // ♂'s 3-point talisman: every soldier may strike across its cell's edges.
  const extra: EdgeExtra | undefined =
    open.size === 0 ? champions : (into, from) => (open.has(from) ? Math.max(0, soldiers - edgeCap(shell, cells, into, edge)) : 0) + (champions?.(into, from) ?? 0);
  const order = extra === undefined ? base : base.map((c) => widened(c, extra, input.each));
  const room = order.reduce((n, c) => n + c.edges.reduce((m, e) => m + e.may, 0), 0);
  const harriers = Math.max(0, soldiers - room);
  const cut = Math.min(TUNING.strike.harried, TUNING.strike.harry * harriers);
  let left = soldiers;
  const front = order.map(({ key, edges, full }): FrontStrike => {
    const recovery = input.recovery(key) * (key === lead ? 1 - cut : 1);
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
  return { front, lead, room, harriers, cut, waiting: Math.max(0, left - harriers) };
}

/** The strike per second on each cell struck in `plan`, in the aim's order. */
export const struckIn = (plan: StrikePlan): Record<string, number> => Object.fromEntries(plan.front.filter((c) => c.strike > 0).map((c) => [c.key, c.strike]));

/** Where the soldiers would strike, as a building's site reads it: the orders' `aim` and the `beeline`'s cells, and the cells' levels the warmth is read at (none built up when absent). */
export interface Sights {
  readonly aim: Aim;
  readonly beeline: readonly string[] | null;
  readonly levels?: CellLevels;
  /** What carries the warmth further (`Glow`): none when absent. */
  readonly glow?: Glow;
  /** The held cells whose soldiers strike her cells two away (♂'s 2-point talismans): none when absent. */
  readonly far?: ReadonlySet<string>;
}

/** The front cells of `cells` in the aim's order (`strikePlan`'s, every edge full): the first is the cell the aim points at. */
export const strikeOrder = (shell: Shell, cells: Cells, { aim, beeline, levels = {}, glow, far }: Sights): string[] =>
  ranked(shell, cells, edgesOf(shell, cells, warmthOf(shell, cells, levels, glow), struckFront(shell, cells, far), 1, undefined, far), aim, beeline).map((c) => c.key);
