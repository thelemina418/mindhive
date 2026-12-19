/**
 * What is pointed at (ADR 0024; dance-floor.md, The hive screen; #369): one
 * small signal the map and the tending panel both read, so each says where
 * the other connects. A mouse points (`mouse`), and keyboard focus does what
 * pointing does (`keys`); the mouse's is read first. Pointed at is a cell of
 * the map or a row of the panel. A row names itself once (`data-row`, see
 * `PanelRows.tsx`), and `cellsOf` says which cells it acts on, each by the
 * rule the engine plays by:
 *
 *   soldiers     the cells of hers struck now
 *   workers      where workers stand, the Heart with those waiting
 *   nurses       the nurseries
 *   builders     the cells being built up
 *   champions    where the champions stand
 *   push         the cells the chosen push ranks first (`FIRST`)
 *   push:<word>  the cells that word would rank first
 *   rally        the rally marker's cell
 *   keep         the hive's cells of the front, whose walls are kept
 *   kind:<kind>  where that kind stands, and its sites
 *   level:<cell> the building on that cell, in the build-up order
 *
 * The map rings a pointed row's cells, and the panel rings the rows that act
 * on the selected cell (`rowsOn`). UI state, never saved. `cellsOf` and
 * `rowsOn` are pure.
 */
import { useSignal, type Signal } from '@preact/signals';
import { bees, buildersNow, championPostNow, HEART, hiveFront, kindsHeld, PUSHES, rallyInEffect, shellOf, strikeOrder, strikePlanOf, type BuildingKind, type GameState, type Push } from '../engine/engine';
import { counts } from './marks';

/** A row of the tending panel that acts on cells. */
export type Row = 'soldiers' | 'workers' | 'nurses' | 'builders' | 'champions' | 'push' | `push:${Push}` | 'rally' | 'keep' | `kind:${BuildingKind}` | `level:${string}`;

/** What is pointed at: a cell of the map, a row of the panel, or nothing. */
export type Pointed = { readonly cell: string } | { readonly row: Row } | null;

/** The signal: what a mouse points at, and what keyboard focus is on. */
export interface Pointing {
  readonly mouse: Signal<Pointed>;
  readonly keys: Signal<Pointed>;
}

/** A screen's pointing, nothing pointed at. */
export function usePointing(): Pointing {
  return { mouse: useSignal<Pointed>(null), keys: useSignal<Pointed>(null) };
}

/** What is pointed at now: the mouse's, else the keyboard's. */
export const pointedAt = (p: Pointing): Pointed => p.mouse.value ?? p.keys.value;

/** The cell pointed at, or null. */
export function pointedCell(p: Pointing): string | null {
  const at = pointedAt(p);
  return at !== null && 'cell' in at ? at.cell : null;
}

/** The row pointed at, or null. */
export function pointedRow(p: Pointing): Row | null {
  const at = pointedAt(p);
  return at !== null && 'row' in at ? at.row : null;
}

/** Whether `el` took focus from the keyboard: a click's focus points at nothing the mouse isn't on. Where the browser can't say, it did. */
export function byKeyboard(el: Element): boolean {
  try {
    return el.matches(':focus-visible');
  } catch {
    return true;
  }
}

/** How many of the front's cells a push is said to rank first. */
export const FIRST = 3;

/** The cells `push` ranks first on the front now, the rally marker's pull in it. */
const ranksFirst = (state: GameState, push: Push): string[] =>
  strikeOrder(shellOf(state), state.map.cells, { push, rally: rallyInEffect(state), levels: state.levels }).slice(0, FIRST);

const isPush = (word: string): word is Push => (PUSHES as readonly string[]).includes(word);

/** The cells of `state` whose building or site is of `kind`. */
const standing = (state: GameState, kind: string): string[] => [...Object.entries(state.buildings), ...Object.entries(state.sites)].filter(([, k]) => k === kind).map(([key]) => key);

/** The cells the panel's row `row` acts on now, each once, by key. */
export function cellsOf(state: GameState, row: Row): string[] {
  const cells = state.map.cells;
  const found = ((): string[] => {
    if (row.startsWith('kind:')) return standing(state, row.slice(5));
    if (row.startsWith('level:')) return state.buildings[row.slice(6)] === undefined ? [] : [row.slice(6)];
    if (row.startsWith('push:')) return isPush(row.slice(5)) ? ranksFirst(state, row.slice(5) as Push) : [];
    switch (row) {
      case 'soldiers':
        return strikePlanOf(state)
          .front.filter((c) => c.strike > 0)
          .map((c) => c.key);
      case 'workers':
        return [...counts(state)].filter(([, c]) => c.worker > 0).map(([key]) => key);
      case 'nurses':
        return Object.keys(state.buildings).filter((key) => state.buildings[key] === 'nursery');
      case 'builders':
        return buildersNow(state).map((b) => b.key);
      case 'champions':
        return bees(state).champions > 0 ? [championPostNow(state) ?? HEART] : [];
      case 'push':
        return ranksFirst(state, state.orders.push);
      case 'rally': {
        const rally = rallyInEffect(state);
        return rally === null ? [] : [rally];
      }
      case 'keep':
        return shellOf(state).husks === null ? [] : hiveFront(state);
      default:
        return [];
    }
  })();
  return [...new Set(found)].filter((key) => cells[key] !== undefined).sort();
}

/** The rows that may act on a cell, a push's words apart: those are pointed at, and say what each would do. */
const rows = (state: GameState): Row[] => [
  'soldiers',
  'workers',
  'nurses',
  'builders',
  'push',
  'rally',
  'champions',
  'keep',
  ...kindsHeld(state).map((kind): Row => `kind:${kind}`),
  ...Object.keys(state.buildings).map((cell): Row => `level:${cell}`),
];

/** The panel's rows that act on `cell` now, in the panel's order. */
export const rowsOn = (state: GameState, cell: string): Row[] => (state.map.cells[cell] === undefined ? [] : rows(state).filter((row) => cellsOf(state, row).includes(cell)));
