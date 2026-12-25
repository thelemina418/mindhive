/**
 * The Inspector (spec 02, Drawing it; spec 04, UI; ADR 0024, #368; ADR 0025,
 * #382): the one boxed block with the map, in the band under it that the
 * map's box stops short of, so it covers no cell however the map is panned.
 * It is a card for the clicked cell (`InspectorCard.tsx`, `inspect.ts`): a
 * plate of the cell's side at its left, a heading that is what is particular
 * about the cell, one lead with a bar, a line of short facts. At the
 * heading's right, in tending only, what may be done there: `Beeline` on
 * any cell of hers, with the pennant before it, which draws the shortest
 * beeline to it (spec 04, The beeline), `Clear beeline` on the beeline's last,
 * and on a building's cell `Move` (spec 09, Buildings), and on a held
 * deposit `Raise comb` (spec 04, Combs), drawn disabled while the hive has
 * too few workers. `Move` arms a pick: the next click on a cell that would
 * take it moves the building there (`clickCell`), and a click anywhere else
 * cancels it (`cancelPick`), as Esc does (`disarmOnEscape`). Every action
 * asks `permits`: `Move` is drawn disabled when no cell would take the
 * building. During focus and breathers it shows the card alone. A planet
 * clicked in the planet row has a card in the same grammar, its symbol on the
 * plate (spec 07). It is always on the hive screen, at one fixed size
 * whatever it shows (The No-Shift Rule); with nothing selected it is blank.
 * A click on the cell already inspected clears it. On desktop the frame
 * hands it the cell a mouse points at, over the one clicked (#302; The
 * Pointing Rule), so pointing previews and a click pins. It is never a
 * tooltip: it does not move to the pointer.
 */
import type { Signal } from '@preact/signals';
import { buildingOn, heldDeposit, isPlanet, permits, beelineInEffect, shellOf, shortestBeeline, waitsFor, type Action, type BuildingKind, type GameState, type Intent } from '../engine/engine';
import { mayMoveNow, moveTo } from './carrying';
import { sender } from './send';
import { inspection, sideOf } from './inspect';
import { planetInspection } from './inspectPlanet';
import { Card, type Mark } from './InspectorCard';
import { Pennant } from './Pennant';
import { lookOf } from './sigils';

export interface InspectorProps {
  state: GameState;
  /** The cell inspected, a planet clicked in the planet row, or null: the Inspector is empty. */
  cell: string | null;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The building `Move` has armed to move, or null: UI state, never saved. */
  moving: Signal<BuildingKind | null>;
}

/**
 * A click on the map's cell `key`: with a move armed, the building moves
 * there when it may, and the Inspector follows it; any other click spends the
 * pick and inspects the cell, or, on the cell already inspected, clears the
 * Inspector.
 */
export function clickCell(state: GameState, key: string, moving: Signal<BuildingKind | null>, selected: Signal<string | null>, dispatch: (action: Action) => void, now: () => number): void {
  const building = moving.value;
  moving.value = null;
  if (building !== null) sender(state, dispatch, now)(moveTo(building, key));
  selected.value = building === null && selected.value === key ? null : key;
}

/** Esc cancels an armed move: a listener on `doc` while one is. Returns its removal. */
export function disarmOnEscape(doc: Document, moving: Signal<BuildingKind | null>): () => void {
  const off = (e: KeyboardEvent) => {
    if (e.key === 'Escape') moving.value = null;
  };
  doc.addEventListener('keydown', off);
  return () => doc.removeEventListener('keydown', off);
}

/**
 * Cancels an armed pick on any click off the map's cells: a capture-phase
 * listener on `doc` while one is armed. Returns its removal.
 */
export function cancelPick(doc: Document, moving: Signal<BuildingKind | null>): () => void {
  const off = (e: Event) => {
    if (!(e.target instanceof Element && e.target.closest('svg.map [data-cell]'))) moving.value = null;
  };
  doc.addEventListener('click', off, true);
  return () => doc.removeEventListener('click', off, true);
}

export function Inspector({ state: s, cell, dispatch, now, moving }: InspectorProps) {
  // Nothing selected: blank, at the same size.
  if (cell === null) return <aside class="inspector" aria-label="Inspector" data-empty="true" />;
  // A planet clicked in the planet row (spec 07): its readout.
  if (isPlanet(cell)) {
    return (
      <aside class="inspector" aria-label="Inspector" data-side="planet">
        <Card readout={planetInspection(s, cell)} mark={{ side: 'planet', planet: cell }} />
      </aside>
    );
  }
  const tending = waitsFor(s, 'setBeeline') === null;
  // On Choronzon the beeline is scattered: none is in effect, and `permits` refuses every drawing.
  const end = beelineInEffect(s)?.cells.at(-1) === cell;
  const beeline: Intent = { type: 'setBeeline', beeline: end ? null : shortestBeeline(s, cell) };
  const comb: Intent = { type: 'raiseComb', cell };
  const send = sender(s, dispatch, now);
  const building = buildingOn(s.buildings, cell);
  const look = lookOf(shellOf(s));
  const side = sideOf(s, cell);
  const mark: Mark = side === 'shell' ? { side, sigil: look.sigil } : { side };
  const actions = tending && (
    <div class="inspector-actions">
      <button type="button" disabled={(!end && beeline.beeline === null) || permits(s, beeline) !== true} onClick={() => send(beeline)}>
        <Pennant />
        {end ? 'Clear beeline' : 'Beeline'}
      </button>
      {heldDeposit(s, cell) && (
        <button type="button" disabled={permits(s, comb) !== true} onClick={() => send(comb)}>
          Raise comb
        </button>
      )}
      {building !== null && (
        <button type="button" aria-pressed={moving.value === building} disabled={!mayMoveNow(s, building)} onClick={() => (moving.value = building)}>
          Move
        </button>
      )}
    </div>
  );
  return (
    <aside class="inspector" aria-label="Inspector" data-side={side} style={{ '--her': look.hue }}>
      <Card readout={inspection(s, cell)} mark={mark} actions={actions} />
    </aside>
  );
}
