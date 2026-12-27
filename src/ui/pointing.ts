/**
 * What is pointed at (ADR 0024; DESIGN.md, the hive screen; #369): one
 * small signal the map and the tending panel both read, so each says where
 * the other connects. A mouse points (`mouse`), and keyboard focus does what
 * pointing does (`keys`); the mouse's is read first. Pointed at is a cell of
 * the map or a row of the panel. A row names itself once (`data-row`, see
 * `PanelRows.tsx`), and `cellsOf` says which cells it acts on, each by the
 * rule the engine plays by:
 *
 *   soldiers     the cells of the shell's struck now
 *   workers      where workers stand
 *   room         the hive's cells with room for more workers
 *   nurses       the nursery's cell
 *   builders     the cells being built up
 *   priority     the same cells
 *   priority:<word>  the cells that word would have built up
 *   aim          the cells the aim in effect ranks first (`FIRST`)
 *   aim:<word>   the cells that word would rank first
 *   deposits:<yield>  the deposits of that yield the hive holds
 *   deposit:<cell>    that deposit
 *   chandlers    the cells they lay wax on
 *   melissae     the cells their magic wears
 *   unrest        the cells its next surge would strike
 *   building:<kind>  where that building stands
 *   ability:<id>     the cells that Hero ability acts on
 *
 * The map rings a pointed row's cells, and the panel rings the rows that act
 * on the selected cell (`rowsOn`). UI state, never saved. `cellsOf` and
 * `rowsOn` are pure.
 */
import { useSignal, type Signal } from '@preact/signals';
import { BUILDING_KINDS, buildersNow, PRIORITIES, coveredBy, frontWalls, HEART, HERO_ABILITIES, heldDeposit, layingNow, leverOf, magics, AIMS, strikePlanOf, type BuildingKind, type GameState, slotReadouts, stoodOf, workerPlaces, type Aim, type HeroAbilityId, type Priority, type Yield } from '../engine/engine';
import { counts } from './marks';

/** A row of the tending panel that acts on cells. */
export type Row = 'soldiers' | 'workers' | 'room' | 'nurses' | 'builders' | 'chandlers' | 'melissae' | 'aim' | `aim:${Aim}` | 'priority' | `priority:${Priority}` | 'unrest' | `building:${BuildingKind}` | `deposits:${Yield}` | `deposit:${string}` | `ability:${HeroAbilityId}`;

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

/** How many of the front's cells an aim is said to rank first. */
export const FIRST = 3;

/** The cells `aim` ranks first on the front now, as both arms would take them: under `beeline`, its next cell first when the soldiers can reach it. */
const ranksFirst = (state: GameState, aim: Aim): string[] =>
  strikePlanOf({ ...state, orders: { ...state.orders, aim } })
    .front.slice(0, FIRST)
    .map((c) => c.key);

const isPriority = (word: string): word is Priority => (PRIORITIES as readonly string[]).includes(word);

/** The cells the builders there are would raise under `priority`. */
const raisesFirst = (state: GameState, priority: Priority): string[] => buildersNow({ ...state, orders: { ...state.orders, priority } }).map((b) => b.key);

const isAim = (word: string): word is Aim => (AIMS as readonly string[]).includes(word);

/** The Heart, whose the building `kind` is and whose level strengthens its caste; none before it is raised, but for the Heart itself. */
const raised = (state: GameState, kind: string): string[] => (BUILDING_KINDS.some((k) => k === kind && (k === 'heart' || state.buildings[k].level > 0)) ? [HEART] : []);

/** The cells the panel's row `row` acts on now, each once, by key. */
export function cellsOf(state: GameState, row: Row): string[] {
  const cells = state.map.cells;
  const found = ((): string[] => {
    if (row.startsWith('building:')) return raised(state, row.slice(9));
    if (row.startsWith('deposits:')) return Object.keys(cells).filter((key) => heldDeposit(state, key) && cells[key]!.yield === Number(row.slice(9)));
    if (row.startsWith('deposit:')) return [row.slice(8)];
    if (row.startsWith('ability:')) return slotReadouts(state).filter((t) => t.ability === row.slice(8)).flatMap((t) => coveredBy(state, t));
    if (row.startsWith('aim:')) return isAim(row.slice(4)) ? ranksFirst(state, row.slice(4) as Aim) : [];
    if (row.startsWith('priority:')) return isPriority(row.slice(9)) ? raisesFirst(state, row.slice(9) as Priority) : [];
    switch (row) {
      case 'soldiers':
        return strikePlanOf(state)
          .front.filter((c) => c.strike > 0)
          .map((c) => c.key);
      case 'workers':
        return [...counts(state)].filter(([, c]) => c.worker > 0).map(([key]) => key);
      case 'room': {
        const at = counts(state);
        const stood = stoodOf(state);
        return Object.keys(cells).filter((key) => cells[key]!.side === 'hive' && (at.get(key)?.worker ?? 0) < workerPlaces(stood, key));
      }
      case 'nurses':
        return raised(state, 'nursery');
      case 'builders':
      case 'priority':
        return raisesFirst(state, state.orders.priority);
      case 'aim':
        return ranksFirst(state, state.orders.aim);
      case 'chandlers':
        return layingNow(state).map((l) => l.key);
      case 'melissae':
        return Object.keys(magics(state));
      case 'unrest':
        return frontWalls(state).filter((w) => w.next).map((w) => w.key);
      default:
        return [];
    }
  })();
  return [...new Set(found)].filter((key) => cells[key] !== undefined).sort();
}

/** The rows that may act on a cell, an aim's words and each deposit's own apart: those are pointed at, and say what each would do. */
const ROWS: readonly Row[] = ['deposits:8', 'deposits:4', ...BUILDING_KINDS.flatMap((kind): Row[] => [`building:${kind}`, leverOf(kind).caste]), 'priority', 'aim', 'unrest', ...Object.values(HERO_ABILITIES).flatMap((all) => all.map((id): Row => `ability:${id}`))];

/** The panel's rows that act on `cell` now, in the panel's order. */
export const rowsOn = (state: GameState, cell: string): Row[] => (state.map.cells[cell] === undefined ? [] : ROWS.filter((row) => cellsOf(state, row).includes(cell)));
