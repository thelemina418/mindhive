/**
 * The Inspector (spec 02, Drawing it; spec 04, UI; ADR 0024, #368; ADR 0025,
 * #382): the one boxed block with the map, in the band under it that the
 * map's box stops short of, so it covers no cell however the map is panned.
 * It is a card for the clicked cell (`InspectorCard.tsx`, `inspect.ts`): a
 * plate of the cell's side at its left, a heading that is what is particular
 * about the cell, one lead with a bar, a line of short facts. At the
 * heading's right, in tending only, what may be done there: `Beeline` on
 * any cell of the shell's, with the pennant before it, which draws the shortest
 * beeline to it (spec 04, The beeline), or `Clear beeline` on the beeline's last; on a held cell, once the
 * Lodge allows one, the way to the panel's Works (`WorksGroup.tsx`). A comb is raised from
 * its row in the panel, as everything bought is (spec 09, The panel). Every action asks
 * `permits`. During focus and breathers it shows the card alone. A planet
 * clicked in the planet row has a card in the same grammar, its symbol on the
 * plate (spec 07). It is always on the hive screen, at one fixed size
 * whatever it shows (The No-Shift Rule); with nothing selected it is blank.
 * A click on the cell already inspected clears it. On desktop the frame
 * hands it the cell a mouse points at, over the one clicked (#302; The
 * Pointing Rule), so pointing previews and a click pins. It is never a
 * tooltip: it does not move to the pointer.
 */
import type { Signal } from '@preact/signals';
import { isPlanet, permits, beelineInEffect, shellOf, shortestBeeline, waitsFor, workOn, type Action, type Between, type GameState, type Intent } from '../engine/engine';
import { sender } from './send';
import { inspection, sideOf } from './inspect';
import { planetInspection } from './inspectPlanet';
import { Card, type Mark } from './InspectorCard';
import { Pennant } from './Pennant';
import { ordersWork } from './WorksGroup';
import { lookOf } from './sigils';

export interface InspectorProps {
  state: GameState;
  /** The cell inspected, a planet clicked in the planet row, or null: the Inspector is empty. */
  cell: string | null;
  /** The totals between the hive's steps, while it plays. */
  run?: Between | null;
  /** Goes to the panel's Works with the cell selected (`WorksGroup.tsx`). */
  onWork?: (cell: string) => void;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** A click on the map's cell `key`: inspects it, or, on the cell already inspected, clears the Inspector. */
export function clickCell(key: string, selected: Signal<string | null>): void {
  selected.value = selected.value === key ? null : key;
}

/** The beeline action on `cell`, as its button and `b` give it: the shortest beeline to it, or none where the beeline in effect ends there (`end`). On Choronzon the beeline is scattered: none is in effect, and `permits` refuses every drawing. */
export function beelineTo(s: GameState, cell: string): { readonly end: boolean; readonly intent: Extract<Intent, { type: 'setBeeline' }>; readonly may: boolean } {
  const end = beelineInEffect(s)?.cells.at(-1) === cell;
  const intent = { type: 'setBeeline', beeline: end ? null : shortestBeeline(s, cell) } as const;
  return { end, intent, may: (end || intent.beeline !== null) && permits(s, intent) === true };
}

export function Inspector({ state: s, cell, run = null, onWork, dispatch, now }: InspectorProps) {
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
  const { end, intent, may } = beelineTo(s, cell);
  const send = sender(s, dispatch, now);
  const look = lookOf(shellOf(s));
  const side = sideOf(s, cell);
  const mark: Mark = side === 'shell' ? { side, sigil: look.sigil } : { side };
  const actions = tending && (
    <div class="inspector-actions">
      {onWork && ordersWork(s, cell) ? (
        <button type="button" onClick={() => onWork(cell)}>
          {workOn(s, cell) === null ? 'Build a Work' : 'Works'}
        </button>
      ) : (
        <button type="button" disabled={!may} onClick={() => send(intent)}>
          <Pennant />
          {end ? 'Clear beeline' : 'Beeline'}
        </button>
      )}
    </div>
  );
  return (
    <aside class="inspector" aria-label="Inspector" data-side={side} style={{ '--shell': look.hue }}>
      <Card readout={inspection(s, cell, run)} mark={mark} actions={actions} />
    </aside>
  );
}
