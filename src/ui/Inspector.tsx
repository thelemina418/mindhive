/**
 * The Inspector (spec 02, Drawing it; spec 04, UI): the clicked cell's lines,
 * and below them, in tending only, what may be done there: `Rally here` on
 * any cell, `Clear rally` on the rally marker's own, and on a building's or
 * a site's cell `Move` and `Take down` (spec 04, Placement and sites).
 * `Move` arms a pick: the next click on a cell that would take it moves the
 * building or site there (`clickCell`), and a click anywhere else cancels it
 * (`cancelPick`); Esc cancels it too, and disarms a kind armed in the
 * buildings panel (`disarmOnEscape`). Every action asks `permits`: `Move` is
 * drawn disabled when no cell would take the building or site. During focus and
 * breathers it shows the lines alone. A planet clicked in the planet row
 * shows its lines alone (spec 07). It is always on the hive screen, at one
 * fixed size (DESIGN.md, The No-Shift Rule): with nothing selected it is empty,
 * only its corners drawn. Its actions stay under its lines; a cell with more
 * lines than it holds scrolls its lines, never its actions (#311).
 * A click on the cell already inspected clears it. On desktop the column
 * hands it the cell a mouse points at, over the one clicked (#302; DESIGN.md,
 * The Pointing Rule), so pointing previews and a click pins.
 */
import { Fragment } from 'preact';
import type { Signal } from '@preact/signals';
import { inBivouac, isPlanet, permits, rallyInEffect, waitsFor, type Action, type BuildingKind, type GameState, type Intent } from '../engine/engine';
import { sender } from './send';
import { inspectorLines, planetLines } from './inspect';

export interface InspectorProps {
  state: GameState;
  /** The cell inspected, a planet clicked in the planet row, or null: the Inspector is empty. */
  cell: string | null;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The cell whose building or site `Move` has armed to move, or null: UI state, never saved. */
  moving: Signal<string | null>;
}

/** What a click on the map may be armed to do: place a kind (the buildings panel), or move what is on a cell (`Move`). UI state, never saved. */
export interface Picks {
  /** The kind armed for placement, or null. */
  readonly armed: Signal<BuildingKind | null>;
  /** The cell whose building or site `Move` has armed to move, or null. */
  readonly moving: Signal<string | null>;
}

/**
 * A click on the map's cell `key`: with a kind armed, it is placed there
 * when it may be, the kind staying armed and the Inspector following it,
 * and a cell that won't take it disarms the kind and is inspected; with a
 * move armed, the building or site moves there when it may, and the
 * Inspector follows it; any other click spends the pick and inspects the
 * cell, or, on the cell already inspected, clears the Inspector.
 */
export function clickCell(state: GameState, key: string, { armed, moving }: Picks, selected: Signal<string | null>, dispatch: (action: Action) => void, now: () => number): void {
  const kind = armed.value;
  if (kind !== null) {
    const place: Intent = { type: 'place', kind, cell: key };
    if (permits(state, place) === true) {
      sender(state, dispatch, now)(place);
      selected.value = key;
      return;
    }
    armed.value = null;
  }
  const from = moving.value;
  moving.value = null;
  if (from !== null) sender(state, dispatch, now)({ type: 'moveBuilding', from, to: key });
  selected.value = from === null && selected.value === key ? null : key;
}

/** Esc disarms a kind armed for placement and cancels a move: a listener on `doc` while either is armed. Returns its removal. */
export function disarmOnEscape(doc: Document, { armed, moving }: Picks): () => void {
  const off = (e: KeyboardEvent) => {
    if (e.key !== 'Escape') return;
    armed.value = null;
    moving.value = null;
  };
  doc.addEventListener('keydown', off);
  return () => doc.removeEventListener('keydown', off);
}

/**
 * Cancels an armed pick on any click off the map's cells: a capture-phase
 * listener on `doc` while one is armed. Returns its removal.
 */
export function cancelPick(doc: Document, moving: Signal<string | null>): () => void {
  const off = (e: Event) => {
    if (!(e.target instanceof Element && e.target.closest('svg.map [data-cell]'))) moving.value = null;
  };
  doc.addEventListener('click', off, true);
  return () => doc.removeEventListener('click', off, true);
}

/** One readout line, which wraps only between its parts (`Hold 100 ·` | `fort ×4`), never inside one. */
function Line({ line }: { line: string }) {
  const parts = line.split(' · ');
  return (
    <p>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span class="part">{i < parts.length - 1 ? `${part} ·` : part}</span>
        </Fragment>
      ))}
    </p>
  );
}

export function Inspector({ state: s, cell, dispatch, now, moving }: InspectorProps) {
  // Nothing selected: the empty slot, at the same size.
  if (cell === null) return <aside class="inspector" aria-label="Inspector" data-empty="true" />;
  // A planet clicked in the planet row (spec 07): its lines, and nothing to do there.
  if (isPlanet(cell)) {
    return (
      <aside class="inspector" aria-label="Inspector">
        <div class="inspector-lines">
          {planetLines(s, cell).map((line) => (
            <Line key={line} line={line} />
          ))}
        </div>
      </aside>
    );
  }
  // In the bivouac the map is a preview: its cells are read, and nothing is done there.
  const tending = waitsFor(s, 'setRally') === null && !inBivouac(s);
  // On Choronzon the marker is scattered: none is in effect, and `permits` refuses every setting.
  const marked = rallyInEffect(s) === cell;
  const rally: Intent = { type: 'setRally', rally: marked ? null : cell };
  const down: Intent = { type: 'takeDown', cell };
  const send = sender(s, dispatch, now);
  const standing = s.buildings[cell] !== undefined || s.sites[cell] !== undefined;
  // Move arms a pick, so it asks whether any cell would take the building or site: none in a full hive.
  const mayMove = standing && Object.keys(s.map.cells).some((to) => permits(s, { type: 'moveBuilding', from: cell, to }) === true);
  return (
    <aside class="inspector" aria-label="Inspector">
      <div class="inspector-lines">
        {inspectorLines(s, cell).map((line) => (
          <Line key={line} line={line} />
        ))}
      </div>
      {tending && (
        <div class="inspector-actions">
          <button type="button" disabled={permits(s, rally) !== true} onClick={() => send(rally)}>
            {marked ? 'Clear rally' : 'Rally here'}
          </button>
          {standing && (
            <button type="button" aria-pressed={moving.value === cell} disabled={!mayMove} onClick={() => (moving.value = cell)}>
              Move
            </button>
          )}
          {standing && (
            <button type="button" disabled={permits(s, down) !== true} onClick={() => send(down)}>
              Take down
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
