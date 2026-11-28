/**
 * The pace players' Citrinitas rules (spec 07, Pace runner; #30): the ♄
 * habit, Kronos and decans, beside the meeting rule in `meeting.ts`. Each acts only through `apply`.
 */
import {
  apply,
  bulkBoughtDecans,
  buyCheapestWhileAffordable,
  CATALOGUE,
  cellsWithin,
  decanCost,
  DECANS,
  hexOf,
  hiveRates,
  keyOf,
  spiritForms,
  type CellKey,
  type GameState,
  type Hex,
  type Route,
} from '../engine/engine';
import { gt, ZERO } from '../engine/num';

/** The name of the habit the players attune to ♄. */
export const SATURN_HABIT = 'Study';

/**
 * Attunes a new habit to ♄ once it is unsealed, as a person who has just
 * unsealed a planet starts working on it; the runner works every habit in
 * turn. Nothing while ♄ is sealed or once a habit is attuned to it.
 */
export function attuneSaturn(state: GameState, at: number): GameState {
  if (!state.unsealed.includes('Saturn') || state.habits.some((h) => h.planet === 'Saturn')) return state;
  return apply(state, { type: 'createHabit', name: SATURN_HABIT, planet: 'Saturn', at });
}

/** Whether `content` is a Kronos. */
const isKronos = (state: GameState, k: CellKey): boolean => {
  const content = state.hive.contents[k];
  return content?.kind === 'glyph' && content.variety === 'Kronos';
};

/** How many sources have no route to the Heart. */
const strandedCount = (state: GameState): number => hiveRates(state).routes.filter((r) => !r.cells).length;

/** A route a Kronos is wanted on: its source's cell, and its cells between the source and the Heart. */
interface Wanted {
  readonly source: CellKey;
  readonly cells: readonly CellKey[];
}

/**
 * The routes a Kronos is wanted on: every route with qi, busiest first (the
 * honey its source makes), but those already through a crystal, which a
 * second crystal would not raise.
 */
function wantedRoutes(state: GameState): Wanted[] {
  const rates = hiveRates(state);
  const crystals = new Set(state.hive.crystals);
  const honey = (r: Route) => rates.bySource[keyOf(r.source)] ?? ZERO;
  return rates.routes
    .filter((r) => r.cells && gt(honey(r), 0))
    .sort((a, b) => honey(b).cmp(honey(a)))
    .map((r) => ({ source: keyOf(r.source), cells: r.cells!.slice(1, -1).map(keyOf) }))
    .filter((r) => !r.cells.some((k) => crystals.has(k)));
}

/**
 * Places each Kronos (spec 07, Pace runner): on the busiest route where its
 * closed sides break no route, and, once its cell has crystallised, on an
 * uncrystallised cell of the busiest route not yet through a crystal. In
 * `cellsWithin` order, a Kronos stays while its cell is uncrystallised and
 * on a wanted route no earlier Kronos holds; else it is swapped, through
 * `apply`, with the glyph or Conduit (never a source) on the cell of the
 * first such route with most qi through it. A swap that strands a source,
 * turns the route away from the Kronos, or unmakes Spirit is not made, and the next cell, then the next route, is
 * tried.
 */
export function placeKronos(state: GameState, at: number): GameState {
  let s = state;
  const held = new Set<CellKey>();
  for (const cell of cellsWithin(s.hive.maxRadius)) {
    const k = keyOf(cell);
    if (!isKronos(s, k)) continue;
    const routes = wantedRoutes(s).filter((r) => !held.has(r.source));
    const on = routes.find((r) => r.cells.includes(k));
    if (on && !s.hive.crystals.includes(k)) {
      held.add(on.source);
      continue;
    }
    const moved = ontoBusyRoute(s, cell, routes, at);
    if (!moved) continue;
    s = moved.state;
    held.add(moved.route);
  }
  return s;
}

/** Whether the cell holds something a Kronos may be swapped with: a glyph that is not a source, or a sigil. */
function swappable(state: GameState, k: CellKey): boolean {
  const content = state.hive.contents[k];
  return !!content && (content.kind === 'sigil' || (!CATALOGUE[content.variety].emits && content.variety !== 'Kronos'));
}

/** The Kronos on `from` swapped onto the busiest cell of the first of `routes` that takes it; null when none does. */
function ontoBusyRoute(state: GameState, from: Hex, routes: readonly Wanted[], at: number): { state: GameState; route: CellKey } | null {
  const byCell = hiveRates(state).byCell;
  const through = (k: CellKey) => byCell[k]?.through ?? ZERO;
  const crystals = new Set(state.hive.crystals);
  const spirit = spiritForms(hiveRates(state));
  const stranded = strandedCount(state);
  for (const route of routes) {
    // Array.sort is stable, so cells with equal qi keep route order.
    const cells = route.cells.filter((k) => !crystals.has(k) && swappable(state, k)).sort((a, b) => through(b).cmp(through(a)));
    for (const k of cells) {
      const swapped = apply(state, { type: 'swap', a: from, b: hexOf(k), at });
      if (swapped === state || strandedCount(swapped) > stranded) continue;
      // Its closed sides can turn the route away from it, leaving it no qi to crystallise.
      if (!gt(hiveRates(swapped).byCell[k]?.through ?? ZERO, 0)) continue;
      if (spirit && !spiritForms(hiveRates(swapped))) continue;
      return { state: swapped, route: route.source };
    }
  }
  return null;
}

/**
 * Spends the honey the signs leave on decans (spec 07, Pace runner), only
 * through `apply`: while any revealed decan's next level is affordable, one
 * level of the one whose next level costs least, DECANS order on a tie.
 * With Multiplicatio's honey (#62) it first buys in bulk the levels that
 * rule buys first (`bulkBoughtDecans`, as auto-buy does for signs), the one
 * step not made through `apply`, since a level at a time would take
 * thousands of steps in every hive.
 */
export const buyDecansCheapest = (state: GameState, at: number): GameState =>
  buyCheapestWhileAffordable(
    bulkBoughtDecans(state),
    (s) => DECANS.filter((d) => s.revealedDecans.includes(d.decan)).map((d) => ({ item: d.decan, cost: decanCost(s, d.decan) })),
    // Refused (outside tending, or an honesty report owed): nothing more to buy now.
    (s, decan) => apply(s, { type: 'buyDecan', decan, max: false, at }),
  );
