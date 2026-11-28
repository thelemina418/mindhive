/**
 * The pace players' meeting rule (spec 07, Pace runner; #30): once the
 * Abyss is in reach, build a meeting on ring 4 beside the Supernals sanctum,
 * so its Spirit diverts into the one cell that takes nothing else.
 *
 * Routes run inward, so a ring-4 cell's neighbours with qi through them are
 * its own route's next cell and the sources beside it: three tints at most.
 * The rule finds its fourth with the varieties made for it (#27, #28):
 *
 *   Shemesh (Fire, a source) on a ring-4 cell S beside M,
 *   Aphrodite (Earth) on M, a ring-4 cell beside the Supernals, pulling
 *     Shemesh's qi through M (a source beside her is drawn into her route),
 *   Hermes (Air) on the ring-3 cell x inward of M, on her route,
 *   Levanah (Water) on y, the ring-2 cell straight on from M through x: she
 *     meets across a cell, so M counts her as beside it.
 *
 * M then meets (Earth, Fire, Air, Water) and its qi leaves as Spirit,
 * diverting into the Supernals when it is the target. Each piece is put on
 * its cell through `apply`: whatever is there is removed, and when its
 * planet's allowance is all placed, that planet's glyph off the plan with the
 * least qi through it is removed first. The pieces taken off are placed again
 * by the player's own placement. The candidates are tried in a fixed order
 * (each M in DIRECTIONS order around the Supernals, each S and x around M),
 * and the first that meets is kept: no layouts are compared. A person reads
 * the varieties' lines and lays the five cells; they don't search.
 */
import {
  apply,
  arcOf,
  cellsWithin,
  CATALOGUE,
  hexOf,
  hiveRates,
  keyOf,
  neighbours,
  remaining,
  ring,
  type GameState,
  type Hex,
  type Variety,
} from '../engine/engine';
import type { TendingMove } from './run';

/** The Supernals sanctum's cell while it is sealed, in a Citrinitas hive not yet past the Abyss; else null. */
function sealedSupernals(state: GameState): Hex | null {
  if (arcOf(state) !== 'Citrinitas' || state.abyssCrossed) return null;
  const site = state.hive.sanctums.Supernals;
  return site && state.hive.cells[site]?.kind === 'sealed' ? hexOf(site) : null;
}

const isOpen = (state: GameState, c: Hex): boolean => state.hive.cells[keyOf(c)]?.kind === 'open';

/** Whether some ring-4 cell beside the Supernals is a meeting with qi through it. */
export function meetsBeside(state: GameState, supernals: Hex): boolean {
  const byCell = hiveRates(state).byCell;
  return neighbours(supernals).some((c) => {
    const flow = byCell[keyOf(c)];
    return ring(c) === 4 && !!flow?.meeting && flow.through.gt(0);
  });
}

/**
 * `variety` put on `cell` through `apply`, clearing the cell and, when its
 * planet's allowance is all placed, the least-used glyph of that planet off
 * `plan`; null when the engine refuses.
 */
export function putOn(state: GameState, cell: Hex, variety: Variety, plan: readonly Hex[], at: number): GameState | null {
  const here = state.hive.contents[keyOf(cell)];
  if (here?.kind === 'glyph' && here.variety === variety) return state;
  let s = here ? apply(state, { type: 'remove', cell, at }) : state;
  const { planet } = CATALOGUE[variety];
  if (remaining(s, planet) <= 0) {
    const byCell = hiveRates(s).byCell;
    const through = (c: Hex) => byCell[keyOf(c)]?.through.toNumber() ?? 0;
    const off = cellsWithin(s.hive.maxRadius)
      .filter((c) => !plan.some((p) => keyOf(p) === keyOf(c)))
      .filter((c) => {
        const content = s.hive.contents[keyOf(c)];
        return content?.kind === 'glyph' && content.planet === planet;
      })
      // Strictly less replaces, so ties keep cellsWithin order.
      .reduce<Hex | null>((a, c) => (a === null || through(c) < through(a) ? c : a), null);
    if (!off) return null;
    s = apply(s, { type: 'remove', cell: off, at });
  }
  const placed = apply(s, { type: 'place', variety, cell, at });
  return placed === s ? null : placed;
}

/** The plans the rule tries, in order: [S, M, x, y] for each M beside the Supernals, S beside M, and x inward of M with y straight on at ring 2. */
function plans(state: GameState, supernals: Hex): Hex[][] {
  const out: Hex[][] = [];
  for (const m of neighbours(supernals).filter((c) => ring(c) === 4 && isOpen(state, c))) {
    for (const s of neighbours(m).filter((c) => ring(c) === 4 && isOpen(state, c))) {
      for (const x of neighbours(m).filter((c) => ring(c) === 3 && isOpen(state, c))) {
        const y = { q: 2 * x.q - m.q, r: 2 * x.r - m.r };
        if (ring(y) === 2 && isOpen(state, y)) out.push([s, m, x, y]);
      }
    }
  }
  return out;
}

const PIECES: readonly Variety[] = ['Shemesh', 'Aphrodite', 'Hermes', 'Levanah'];

/**
 * The meeting rule as a tending move, with the player's own placement
 * (`place`) to lay out again whatever the plan took off the hive. Changes
 * nothing outside Citrinitas, once the Abyss is crossed, while a meeting
 * beside the Supernals already stands, or when no plan meets.
 */
export function buildMeeting(place: (state: GameState, at: number) => GameState): TendingMove['tend'] {
  return (state, at) => {
    const supernals = sealedSupernals(state);
    if (!supernals || meetsBeside(state, supernals)) return state;
    for (const plan of plans(state, supernals)) {
      let s: GameState | null = state;
      for (const [i, cell] of plan.entries()) s = s && putOn(s, cell, PIECES[i]!, plan, at);
      if (!s) continue;
      const laid = place(s, at);
      if (meetsBeside(laid, supernals)) return laid;
    }
    return state;
  };
}
