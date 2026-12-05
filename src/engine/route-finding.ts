/**
 * Finding the routes qi takes to the Heart, for the router (02-hive.md,
 * Routing and rates): a source's shortest route, an Aphrodite's pull, and the
 * route tail Nun decays stranded qi into. Pure.
 */
import { HEART, hexOf, keyOf, neighbours, ring, type CellKey, type Hex, type Hive } from './hive';
import { glyphAt } from './placement';
import { stepsOn } from './reach';
import { reachesTarget } from './target';
import { drainAt } from './walk';
import type { Route } from './routing';

/** What a chain from the source has made of its cells so far: whether it passes the target, and the share of qi its drains keep. */
interface Passage {
  readonly past: boolean;
  readonly kept: number;
}

/** A cell's best chain from the source: the cell it comes from (null at the source) and its `Passage`. */
interface BestChain extends Passage {
  readonly from: CellKey | null;
}

/**
 * What routing reads of each cell of one hive, worked out once and shared by
 * every route found on it (spec 17 review: the tie-break made each route read
 * every cell it met afresh, and the searching player's pace runs timed out).
 * Make one per hive, as `hiveRates` does; a route found with none makes its own.
 */
export interface RouteCells {
  /** The cells a chain may step to next from a cell (`stepsOn`). */
  readonly steps: (k: CellKey) => readonly CellKey[];
  /** The cell's own part of a passage: whether it diverts into the target, and the share its drain keeps. */
  readonly passage: (k: CellKey) => Passage;
}

/** Fresh `RouteCells` for `hive`, each answer worked out on first asking. */
export function routeCells(hive: Hive): RouteCells {
  const stepsOf = stepsOn(hive);
  const steps = new Map<CellKey, CellKey[]>();
  const passages = new Map<CellKey, Passage>();
  return {
    steps: (k) => steps.get(k) ?? steps.set(k, stepsOf(hexOf(k)).map(keyOf)).get(k)!,
    passage: (k) => {
      let p = passages.get(k);
      if (!p) {
        const c = hexOf(k);
        p = { past: reachesTarget(hive, c), kept: 1 - (glyphAt(hive, c) ? drainAt(hive, c) : 0) };
        passages.set(k, p);
      }
      return p;
    },
  };
}

/**
 * The shortest chain of occupied cells from `source` to the Heart, or null
 * when there is none. Among chains of equal length it takes, in order: the one
 * past the target (through a glyph that diverts into it, `reachesTarget`);
 * the one least drained (the most qi kept through its glyphs' drains, as the
 * layout sets them); then the earlier direction in E, NE, NW, W, SW, SE order
 * at the earliest step, so the route found among equals is always the same
 * one. The `avoid` cell, if given, is treated as empty. A jump across one
 * empty cell (Thoth) is one step, and the cell jumped is not on the route.
 */
export function route(hive: Hive, source: Hex, avoid?: Hex, cells: RouteCells = routeCells(hive)): Hex[] | null {
  const { steps, passage: passageOf } = cells;
  const goal = keyOf(HEART);
  const passes = (k: CellKey) => !!hive.contents[k] && !(avoid && k === keyOf(avoid));
  // Breadth-first from the source, level by level, each cell's steps in order: `order` is the order met, `metAt` each cell's place in it.
  const depth = new Map<CellKey, number>([[keyOf(source), 0]]);
  const metAt = new Map<CellKey, number>([[keyOf(source), 0]]);
  const order: CellKey[] = [keyOf(source)];
  for (let i = 0; i < order.length && !depth.has(goal); i++) {
    const here = order[i]!;
    const d = depth.get(here)!;
    for (const k of steps(here)) {
      if (depth.has(k) || (k !== goal && !passes(k))) continue;
      depth.set(k, d + 1);
      metAt.set(k, order.length);
      order.push(k);
    }
  }
  if (!depth.has(goal)) return null;
  // Each cell's best chain from the source over the shortest steps into it,
  // ties going to the predecessor met first: with nothing else between them,
  // that is the direction order, the chain plain breadth-first search finds.
  const best = new Map<CellKey, BestChain>();
  best.set(keyOf(source), { from: null, ...passageOf(keyOf(source)) });
  for (const k of order.slice(1)) {
    const d = depth.get(k)!;
    const cellPassage: Passage = k === goal ? { past: false, kept: 1 } : passageOf(k);
    let chosen: BestChain | null = null;
    // The cells one step back, in the order met (links run both ways, `reach.ts`).
    const back = steps(k).filter((p) => p !== goal && depth.get(p) === d - 1 && steps(p).includes(k));
    for (const p of back.sort((a, b) => metAt.get(a)! - metAt.get(b)!)) {
      const before = best.get(p)!;
      const here: BestChain = { from: p, past: before.past || cellPassage.past, kept: before.kept * cellPassage.kept };
      if (!chosen || better(here, chosen)) chosen = here;
    }
    best.set(k, chosen!);
  }
  const chain: Hex[] = [];
  for (let at: CellKey | null = goal; at !== null; at = best.get(at)!.from) chain.unshift(hexOf(at));
  return chain;
}

/** Whether chain `a` beats chain `b` of equal length: past the target first, then less drained. */
function better(a: Passage, b: Passage): boolean {
  if (a.past !== b.past) return a.past;
  return a.kept > b.kept * (1 + 1e-12);
}

/**
 * An adjacent Aphrodite draws a source's qi into her own route, even when the
 * source has a shorter one: the source's cell, then her route to the Heart.
 * Her route here is her shortest one that does not run back through the
 * source, so the source's glyph applies once; without one she cannot pull it.
 * The first Aphrodite able to pull, in E, NE, NW, W, SW, SE order, wins.
 */
export function pulledRoute(hive: Hive, source: Hex, cells: RouteCells = routeCells(hive)): Hex[] | null {
  for (const n of neighbours(source)) {
    if (!glyphAt(hive, n)?.pulls) continue;
    // Her route avoids the source, which changes only which cells pass, never what a cell is, so the shared cells hold.
    const hers = route(hive, n, source, cells);
    if (hers) return [source, ...hers];
  }
  return null;
}

/** Hex distance between two cells. */
const distance = (a: Hex, b: Hex): number => ring({ q: a.q - b.q, r: a.r - b.r });

/**
 * The rest of the route from the route cell nearest `from` (the Heart
 * included), or null when no source has a route. Ties go to the cell met first
 * walking the routes in order, each from source to Heart.
 */
export function nearestRouteTail(routes: readonly Route[], from: Hex): readonly Hex[] | null {
  let best: { cells: readonly Hex[]; at: number; d: number } | null = null;
  for (const { cells } of routes) {
    cells?.forEach((c, at) => {
      const d = distance(c, from);
      if (!best || d < best.d) best = { cells, at, d };
    });
  }
  const found = best as { cells: readonly Hex[]; at: number } | null;
  return found && found.cells.slice(found.at);
}
