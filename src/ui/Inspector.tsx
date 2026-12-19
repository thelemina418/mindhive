/**
 * The Inspector (spec 02, Drawing it; spec 04, UI; ADR 0024, #368): the one
 * boxed block with the map, in the band under it that the map's box stops
 * short of, so it covers no cell however the map is panned. It names the
 * clicked cell: its heading leads with what the cell is (`Deposit ×8 ·
 * Lilith’s · depth 4`), a band of the cell's side down its left edge (honey
 * for the hive's, paint for the Heart, her hue for hers), then label and
 * value rows, the short ones two to a line (`HALF`). At the heading's right,
 * in tending only, what may be done there: `Rally here` on any cell, `Clear
 * rally` on the rally marker's own, and on a building's or a site's cell
 * `Move` and `Take down` (spec 04, Placement and sites). `Move` arms a pick:
 * the next click on a cell that would take it moves the building or site
 * there (`clickCell`), and a click anywhere else cancels it (`cancelPick`);
 * Esc cancels it too, and disarms a kind armed in the Build group
 * (`disarmOnEscape`). Every action asks `permits`: `Move` is drawn disabled
 * when no cell would take the building or site. Under the rows, on a cell
 * that would take a building, `Place` and a button for each kind it would
 * take: the cell first and then the kind (#369; the Build group's kinds do
 * the same, and the kind first is `clickCell`). During focus and breathers
 * it shows the readout alone. A planet clicked in the planet row shows its
 * readout alone (spec 07). It is always on the hive screen, at one fixed size
 * whatever it shows (The No-Shift Rule); with nothing selected it is blank.
 * A click on the cell already inspected clears it. On desktop the frame
 * hands it the cell a mouse points at, over the one clicked (#302; The
 * Pointing Rule), so pointing previews and a click pins. It is never a
 * tooltip: it does not move to the pointer.
 */
import { Fragment } from 'preact';
import type { Signal } from '@preact/signals';
import { HEART, inBivouac, isPlanet, kindsHeld, permits, rallyInEffect, shellOf, waitsFor, type Action, type BuildingKind, type GameState, type Intent } from '../engine/engine';
import { focusCell } from './mapKeys';
import { sender } from './send';
import { inspection, planetInspection, type Readout } from './inspect';
import { lookOf } from './sigils';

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

/** One readout line, which wraps only between its parts (`Hold 100 ·` | `deposit ×4`), never inside one. */
function Parts({ line }: { line: string }) {
  const parts = line.split(' · ');
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>
          {i > 0 && ' '}
          <span class="part">{i < parts.length - 1 ? `${part} ·` : part}</span>
        </Fragment>
      ))}
    </>
  );
}

/** The rows short enough to stand two to a line, by label, so a line's split never depends on a number. */
const HALF: ReadonlySet<string> = new Set(['Level', 'Warmth', 'Hatching', 'Elite', 'Strike', 'Edges', 'Site', 'Waits for']);

/** Each row with where it stands on its line: `left` and `right` for two short rows side by side, null for a row with the line to itself. */
function placed(rows: Readout['rows']): readonly ('left' | 'right' | null)[] {
  const at: ('left' | 'right' | null)[] = rows.map(() => null);
  for (let i = 0; i + 1 < rows.length; i++) {
    if (!HALF.has(rows[i]!.label) || !HALF.has(rows[i + 1]!.label)) continue;
    at[i] = 'left';
    at[i + 1] = 'right';
    i++;
  }
  return at;
}

/** The heading with what may be done there at its right, then the rows, each a label and its value, then `foot`. */
function Read({ readout, children, foot }: { readout: Readout; children?: preact.ComponentChildren; foot?: preact.ComponentChildren }) {
  const at = placed(readout.rows);
  return (
    <div class="inspector-read">
      <div class="inspector-top">
        <p class="inspector-head">
          <Parts line={readout.head} />
        </p>
        {children}
      </div>
      <dl class="inspector-rows">
        {readout.rows.map((r, i) => (
          <div key={r.label} class="row" data-half={at[i] ?? undefined}>
            <dt>{r.label}</dt>
            <dd>
              <Parts line={r.value} />
            </dd>
          </div>
        ))}
      </dl>
      {foot}
    </div>
  );
}

/** Whose side a cell is on, for the band down the block's edge: the Heart, the hive's, or hers. */
const sideOf = (s: GameState, cell: string): 'heart' | 'hive' | 'shell' => (cell === HEART ? 'heart' : s.map.cells[cell]?.side === 'hive' ? 'hive' : 'shell');

export function Inspector({ state: s, cell, dispatch, now, moving }: InspectorProps) {
  // Nothing selected: blank, at the same size.
  if (cell === null) return <aside class="inspector" aria-label="Inspector" data-empty="true" />;
  // A planet clicked in the planet row (spec 07): its readout, and nothing to do there.
  if (isPlanet(cell)) {
    return (
      <aside class="inspector" aria-label="Inspector">
        <Read readout={planetInspection(s, cell)} />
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
  // The cell first, then the kind: each kind this cell would take now.
  const kinds = tending ? kindsHeld(s).filter((kind) => permits(s, { type: 'place', kind, cell }) === true) : [];
  const place = (kind: BuildingKind, e: MouseEvent) => {
    send({ type: 'place', kind, cell });
    // Placed by keyboard, the buttons go with the cell's room: focus returns to the cell on the map.
    if (e.detail === 0) focusCell(document, cell);
  };
  const foot = kinds.length > 0 && (
    <div class="inspector-place" role="group" aria-label="Place a building here">
      <span class="label">Place</span>
      {kinds.map((kind) => (
        <button key={kind} type="button" onClick={(e) => place(kind, e)}>
          {kind}
        </button>
      ))}
    </div>
  );
  return (
    <aside class="inspector" aria-label="Inspector" data-side={sideOf(s, cell)} style={{ '--her': lookOf(shellOf(s)).hue }}>
      <Read readout={inspection(s, cell)} foot={foot}>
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
      </Read>
    </aside>
  );
}
