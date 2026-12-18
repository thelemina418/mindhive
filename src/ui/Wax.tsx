/**
 * The wax section (spec 04, Orders, Walls to keep; spec 02, The tended hive,
 * Push back; #344), after the orders in the column's tending panel, on a
 * shell that sends husks (`showsWalls`). In plain form until the redraw: her
 * alarm with a husk's seconds apart and the wax it takes, what her next step
 * brings, the seconds to her next husk, then the walls-kept order (a tick box
 * for every wall a cell can hold, else a −/+ pair on the number kept), and
 * each of the hive's cells of the front a husk may strike, the least wax
 * first, with its walls and wax. Every control asks `permits`, so all are
 * drawn disabled in focus; the readouts stay live.
 */
import { alarmReadout, frontWalls, keepReadout, permits, wallsCapNow, type Action, type GameState, type Intent } from '../engine/engine';
import { Readout, StepRow } from './Orders';
import { sender } from './send';

export interface WaxProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** Whole seconds, as the section writes them. */
const seconds = (s: number) => `${Math.ceil(s)} s`;

export function Wax({ state: s, dispatch, now }: WaxProps) {
  const a = alarmReadout(s);
  if (a === null) return null;
  const send = sender(s, dispatch, now);
  const keep = s.orders.keep;
  const cap = wallsCapNow(s);
  // Unticked, the number kept starts at every wall a cell holds now; ticked, every wall it ever can.
  const tick: Intent = { type: 'setKeep', keep: keep === 'all' ? cap : 'all' };
  const kept = keep === 'all' ? cap : keep;
  const flying = s.husks.flying.length;
  return (
    <section class="orders wax" aria-label="Wax">
      <h2 class="section-head">Wax</h2>
      <div class="order-row" data-alarm={a.alarm}>
        <Readout r={{ name: 'Her alarm', value: String(a.alarm), effect: `a husk every ${seconds(a.every)} · takes ${a.takes} wax` }} />
      </div>
      <div class="order-row">
        <Readout r={{ name: 'Next step', value: String(a.alarm + 1), effect: `every ${seconds(a.next.every)} · takes ${a.next.takes} wax` }} />
      </div>
      <div class="order-row">
        <Readout r={{ name: 'Next husk', value: `in ${seconds(a.due)}`, effect: flying > 0 ? `${flying} in flight` : null }} />
      </div>
      <label class="order-row tick">
        <input type="checkbox" checked={keep === 'all'} disabled={permits(s, tick) !== true} onChange={() => send(tick)} />
        Keep every wall a cell can hold
      </label>
      {keep === 'all' ? (
        <div class="order-row">
          <Readout r={keepReadout(s)} />
        </div>
      ) : (
        <StepRow r={keepReadout(s)} s={s} send={send} fewer={['Keep fewer walls', { type: 'setKeep', keep: kept - 1 }]} more={['Keep more walls', { type: 'setKeep', keep: kept + 1 }]} />
      )}
      <ul class="front-walls" aria-label="Walls on the front">
        {frontWalls(s).map((w) => (
          <li key={w.key} class={w.stands ? 'order' : 'order weak'} data-walls={w.key}>
            <span class="name">{w.key}</span> · <span class="value">{`${w.full} of ${w.holds} walls`}</span> · <span class="effect">{`${Math.floor(w.wax)} wax${w.stands ? '' : ' · falls to the next husk'}`}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
