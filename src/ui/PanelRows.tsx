/**
 * The tending panel's rows as the pointing reads them (#369; `pointing.ts`).
 * A row names itself once, `{...ring('builders')}`, and no more: the panel
 * listens for the mouse and the keyboard in one place (`rowPointing`) and
 * finds the row under either by that name, and a row is drawn ringed
 * (`data-ringed`, the pencil ring of panels.css) when it is among `ringed`:
 * the rows that act on the selected cell, and the row pointed at while it
 * has cells to show. A row with no cells rings nothing, so the ring always
 * has two ends.
 */
import { createContext } from 'preact';
import { useContext } from 'preact/hooks';
import type { GameState } from '../engine/engine';
import { byKeyboard, cellsOf, pointedRow, rowsOn, type Pointed, type Pointing, type Row } from './pointing';
import type { Signal } from '@preact/signals';

const NONE: ReadonlySet<Row> = new Set();
const Ringed = createContext<ReadonlySet<Row>>(NONE);

/** Hands the rows under it the set drawn ringed. */
export const RingedRows = Ringed.Provider;

/** What a row spreads on its element to name itself: `ring('builders')`. Outside a panel that rings, the name alone. */
export function useRows(): (row: Row | undefined) => { 'data-row'?: Row; 'data-ringed'?: true } {
  const ringed = useContext(Ringed);
  return (row) => (row === undefined ? {} : ringed.has(row) ? { 'data-row': row, 'data-ringed': true } : { 'data-row': row });
}

/** The rows drawn ringed: those that act on the `selected` cell, and the row pointed at, if it acts on any cell. */
export function ringedRows(state: GameState, pointing: Pointing, selected: string | null): ReadonlySet<Row> {
  const out = new Set<Row>(selected === null ? [] : rowsOn(state, selected));
  const row = pointedRow(pointing);
  if (row !== null && cellsOf(state, row).length > 0) out.add(row);
  return out;
}

/** The row an event's target is in: the nearest element that names one. */
function rowAt(target: EventTarget | null): Row | null {
  const el = target instanceof Element ? target.closest('[data-row]') : null;
  return (el?.getAttribute('data-row') as Row | null | undefined) ?? null;
}

/** Sets `signal` to `row`, or to nothing, only when that changes what it points at. */
function point(signal: Signal<Pointed>, row: Row | null): void {
  const now = signal.value;
  if ((now !== null && 'row' in now ? now.row : null) === row && (row !== null || now === null)) return;
  signal.value = row === null ? null : { row };
}

/** The panel's listeners: a mouse over a row points at it (a touch never points), and so does keyboard focus inside it. */
export function rowPointing({ mouse, keys }: Pointing) {
  return {
    onPointerOver: (e: PointerEvent) => {
      if (e.pointerType === 'mouse') point(mouse, rowAt(e.target));
    },
    onPointerLeave: () => point(mouse, null),
    onFocusIn: (e: FocusEvent) => point(keys, e.target instanceof Element && byKeyboard(e.target) ? rowAt(e.target) : null),
    onFocusOut: () => point(keys, null),
  };
}
