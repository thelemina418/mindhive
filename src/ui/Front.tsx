/**
 * The Front group (spec 04, Orders; spec 02, The tended hive, Push back;
 * ADR 0024, #368), second in the tending panel, the front's word beside its
 * caption (`Advancing`; it left the top strip). The three push words as one
 * choice, the chosen one filled, and the rally marker's readout alone: the
 * marker is set from the map, through the Inspector. Once an armoury has
 * room (`champions`), the champions with `Train` and, under them, the tick
 * box that trains them in a session. On a shell that sends husks (`wax`): her alarm
 * with the seconds to her next husk and the wax it takes, and the walls-kept
 * order, a −/+ pair on the number kept and `every` for every wall a cell can
 * hold. A cell's own walls and wax are that cell's reading, in the Inspector
 * (`wallsRow`). Every control asks `permits`, so all are drawn disabled in
 * focus; the readouts stay live.
 */
import { alarmReadout, championsReadout, frontWord, keepReadout, ordersReadout, permits, PUSHES, showsChampions, wallsCapNow, type Action, type GameState, type Intent } from '../engine/engine';
import { Readout, StepRow } from './Bees';
import { useRows } from './PanelRows';
import { sender } from './send';

export interface FrontProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Whether the champions' line shows: once the page has disclosed it (#346); unnamed, while the hive has room for a champion or has one. */
  champions?: boolean;
  /** Whether her alarm and the walls-kept order show: once the page has disclosed them; unnamed, on a shell that sends husks. */
  wax?: boolean;
}

/** Whole seconds, as the group writes them. */
const seconds = (s: number) => `${Math.ceil(s)} s`;

export function Front({ state: s, dispatch, now, champions = showsChampions(s), wax = alarmReadout(s) !== null }: FrontProps) {
  const r = ordersReadout(s);
  const send = sender(s, dispatch, now);
  // The push words wait, as every order does, for the end of focus or a breather; the chosen one is filled.
  const ring = useRows();
  const pushWaits = permits(s, { type: 'setPush', push: s.orders.push === 'wide' ? 'heart' : 'wide' }) !== true;
  return (
    <section class="group front" aria-label="Front">
      <h2 class="section-head">
        Front
        <span class="sep"> · </span>
        <span class="front-word" data-slot="front">
          {frontWord(s)}
        </span>
      </h2>
      <div class="order-row" {...ring('push')}>
        <Readout r={r.push} />
        <span class="choice" role="group" aria-label="Push">
          {PUSHES.map((push) => (
            // Each word names itself too: pointing at one rings the cells it would rank first.
            <button key={push} type="button" aria-pressed={s.orders.push === push} disabled={pushWaits} onClick={() => send({ type: 'setPush', push })} {...ring(`push:${push}`)}>
              {push}
            </button>
          ))}
        </span>
      </div>
      <div class="order-row" {...ring('rally')}>
        <Readout r={r.rally} />
      </div>
      {champions && <Champions state={s} send={send} />}
      {wax && <Walls state={s} send={send} />}
    </section>
  );
}

/** The champions, `Train` beside them, and the training's tick box (spec 04, The tended hive, Orders). */
function Champions({ state, send }: { state: GameState; send: (intent: Intent) => void }) {
  const r = championsReadout(state);
  const training: Intent = { type: 'setTraining', on: !state.orders.train };
  const ring = useRows();
  return (
    <div class="rows champions" role="group" aria-label="Champions">
      <div class="order-row" {...ring('champions')}>
        <Readout r={r.champions} mark="champion" />
        <span class="steps">
          <button type="button" disabled={permits(state, { type: 'train' }) !== true} onClick={() => send({ type: 'train' })}>
            Train
          </button>
        </span>
      </div>
      <label class="order-row tick" data-sub>
        <input type="checkbox" checked={state.orders.train} disabled={permits(state, training) !== true} onChange={() => send(training)} />
        Train champions by themselves in a session
      </label>
    </div>
  );
}

/** Her alarm with her next husk, and the walls-kept order (spec 04, Orders, Walls to keep; #344). */
function Walls({ state: s, send }: { state: GameState; send: (intent: Intent) => void }) {
  const a = alarmReadout(s);
  if (a === null) return null;
  const keep = s.orders.keep;
  const cap = wallsCapNow(s);
  // `every` off, the number kept starts at every wall a cell holds now; on, every wall it ever can.
  const every: Intent = { type: 'setKeep', keep: keep === 'all' ? cap : 'all' };
  const kept = keep === 'all' ? cap : keep;
  return (
    <div class="rows walls" role="group" aria-label="Walls">
      <div class="order-row" data-alarm={a.alarm}>
        <Readout r={{ name: 'Her alarm', value: String(a.alarm), effect: `next husk ${seconds(a.due)} · takes ${a.takes} wax` }} />
      </div>
      <StepRow r={keepReadout(s)} row="keep" s={s} send={send} fewer={['Keep fewer walls', { type: 'setKeep', keep: kept - 1 }]} more={['Keep more walls', { type: 'setKeep', keep: kept + 1 }]}>
        <button type="button" aria-label="Keep every wall a cell can hold" aria-pressed={keep === 'all'} disabled={permits(s, every) !== true} onClick={() => send(every)}>
          every
        </button>
      </StepRow>
    </div>
  );
}
