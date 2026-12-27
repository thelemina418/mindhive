/**
 * The Inspector (spec 02, Drawing it; spec 04, UI; ADR 0024, #368; ADR 0025,
 * #382): the one boxed block with the map, in the band under it that the
 * map's box stops short of, so it covers no cell however the map is panned.
 * It is a card for the clicked cell (`InspectorCard.tsx`, `inspect.ts`), as
 * wide as the foot: who the cell is, what decides it, the bees there and what
 * is happening to it. At the
 * heading's right, in tending only, what may be done there: `Beeline` on
 * any cell of the shell's, with the pennant before it, which draws the shortest
 * beeline to it (spec 04, The beeline), or `Clear beeline` on the beeline's last; on a held cell, once the
 * Lodge allows one, the way to the Works beside the map (`WorksRail.tsx`), and on one with a Work what takes it down (#583). A comb is raised from
 * its row in the panel, as everything bought is (spec 09, The panel). Every action asks
 * `permits`. During focus and breathers it shows the card alone. It is always on the hive screen, at one fixed size
 * whatever it shows (The No-Shift Rule); with nothing selected it reads
 * the Heart, and says so on itself alone (`data-rest`): no cell of the map is
 * marked (#573).
 * A click on the cell already inspected clears it. On desktop the frame
 * hands it the cell a mouse points at, over the one clicked (#302; The
 * Pointing Rule), so pointing previews and a click pins. It is never a
 * tooltip: it does not move to the pointer.
 */
import type { Signal } from '@preact/signals';
import { HEART, permits, beelineInEffect, shellOf, shortestBeeline, waitsFor, workOn, type Action, type Between, type GameState, type Intent } from '../engine/engine';
import { sender } from './send';
import { inspection, sideOf } from './inspect';
import type { Mark } from './CellEmblem';
import { Card } from './InspectorCard';
import { Pennant } from './Pennant';
import { ordersWork } from './WorksRail';
import { workName } from './workWords';
import { lookOf } from './sigils';

export interface InspectorProps {
  state: GameState;
  /** The cell inspected, or null: none is pointed at or selected, and the Heart is read. */
  cell: string | null;
  /** The totals between the hive's steps, while it plays. */
  run?: Between | null;
  /** Goes to the Works beside the map with the cell selected (`WorksRail.tsx`). */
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

export function Inspector({ state: s, cell: inspected, run = null, onWork, dispatch, now }: InspectorProps) {
  const cell = inspected ?? HEART;
  const tending = waitsFor(s, 'setBeeline') === null;
  const { end, intent, may } = beelineTo(s, cell);
  const send = sender(s, dispatch, now);
  const work = workOn(s, cell);
  const look = lookOf(shellOf(s));
  const side = sideOf(s, cell);
  const mark: Mark = side === 'shell' ? { side, sigil: look.sigil } : side === 'hive' ? { side, hero: s.hero?.id ?? null } : { side };
  // On the Heart nothing is ever done but a Work, so no beeline is offered there.
  const actions = tending && (cell !== HEART || (onWork && ordersWork(s, cell))) && (
    <div class="inspector-actions">
      {onWork && ordersWork(s, cell) ? (
        <>
          <button type="button" onClick={() => onWork(cell)}>
            {work === null ? 'Build a Work' : 'Change'}
          </button>
          {work !== null && (
            <button type="button" aria-label={`Take down the ${workName(work.kind)}`} onClick={() => send({ type: 'takeWorkDown', cell })}>
              Take down
            </button>
          )}
        </>
      ) : (
        <button type="button" disabled={!may} onClick={() => send(intent)}>
          <Pennant />
          {end ? 'Clear beeline' : 'Beeline'}
        </button>
      )}
    </div>
  );
  return (
    <aside class="inspector" aria-label="Inspector" data-rest={inspected === null || undefined} data-side={side} style={{ '--shell': look.hue }}>
      <Card readout={inspection(s, cell, run)} mark={mark} actions={actions} />
    </aside>
  );
}
