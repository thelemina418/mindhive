/**
 * The buildings section (spec 04, The tended hive) of the column's tending
 * panel (#322), shown once a point is free or any building stands or is
 * marked (`showsBuildings`): one row per kind held, `nursery · 1 point`, each
 * a button that arms its kind for placement (drawn pressed while armed).
 * While a kind is armed, each click on a cell places it (`clickCell`); Esc, a
 * second click on the kind, or a click on a cell that won't take it disarms
 * it. Then the allowance readout with the next allowance point's price on its
 * button (spec 05); a row for each standing building with levels to build up,
 * `nursery · level 1 of 3 · 1 ordered`, its −/+ taking an entry out of the
 * build-up order or putting one in; and once an armoury has room, the
 * champions with `Train` and the training's tick box. Arming is UI state,
 * never saved; every button waits for tending like the action it leads to.
 */
import type { Signal } from '@preact/signals';
import { buildingsReadout, championsReadout, levelRows, permits, showsChampions, strengthReadout, waitsFor, type Action, type BuildingKind, type GameState, type Intent } from '../engine/engine';
import { D, fmt } from '../engine/num';
import { Readout, StepRow } from './Orders';
import { sender } from './send';

export interface BuildingsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The kind armed for placement, or null: UI state, never saved. */
  armed: Signal<BuildingKind | null>;
  /** Whether the champions' line shows: once the page has disclosed it (#346); unnamed, while the hive has room for a champion or has one. */
  champions?: boolean;
}

export function Buildings({ state: s, dispatch, now, armed, champions = showsChampions(s) }: BuildingsProps) {
  const readout = buildingsReadout(s);
  const tending = waitsFor(s, 'place') === null;
  const send = sender(s, dispatch, now);
  return (
    <section class="buildings" aria-label="Buildings">
      <h2 class="section-head">Buildings</h2>
      <ul class="building-kinds" role="group" aria-label="Place a building">
        {readout.kinds.map(({ kind, points }) => (
          <li key={kind}>
            <button type="button" class="building-kind" aria-pressed={armed.value === kind} disabled={!tending} onClick={() => (armed.value = armed.value === kind ? null : kind)}>
              <span class="name">{kind}</span> · <span class="effect">{points}</span>
            </button>
          </li>
        ))}
      </ul>
      <p class="allowance">
        <span>
          <span class="name">Allowance</span> · <span class="value">{readout.allowance}</span>
        </span>
        <Point state={s} send={send} />
      </p>
      <Levels state={s} send={send} />
      {champions && <Champions state={s} send={send} />}
    </section>
  );
}

/** The next allowance point's button, its price on it (spec 05, UI). */
function Point({ state, send }: { state: GameState; send: (intent: Intent) => void }) {
  const price = `${fmt(D(strengthReadout(state).point.price))} honey`;
  return (
    <button type="button" aria-label={`Allowance point, ${price}`} disabled={permits(state, { type: 'buyPoint' }) !== true} onClick={() => send({ type: 'buyPoint' })}>
      {price}
    </button>
  );
}

/** Each standing building's level, with the build-up order's entries for it (spec 04, The tended hive, Levels). */
function Levels({ state, send }: { state: GameState; send: (intent: Intent) => void }) {
  const rows = levelRows(state);
  if (rows.length === 0) return null;
  return (
    <div class="building-levels" role="group" aria-label="Build-up order">
      {rows.map((r) => (
        <StepRow
          key={r.cell}
          r={{ name: r.kind, value: r.value, effect: r.effect }}
          s={state}
          send={send}
          fewer={[`Order one level fewer for the ${r.kind} at ${r.cell}`, { type: 'unorderLevel', cell: r.cell }]}
          more={[`Order a level for the ${r.kind} at ${r.cell}`, { type: 'orderLevel', cell: r.cell }]}
        />
      ))}
    </div>
  );
}

/** The champions, `Train` beside them, and the training's tick box (spec 04, The tended hive, Orders). */
function Champions({ state, send }: { state: GameState; send: (intent: Intent) => void }) {
  const r = championsReadout(state);
  const training: Intent = { type: 'setTraining', on: !state.orders.train };
  return (
    <div class="champions" aria-label="Champions">
      <div class="order-row">
        <Readout r={r.champions} />
        <span class="steps">
          <button type="button" disabled={permits(state, { type: 'train' }) !== true} onClick={() => send({ type: 'train' })}>
            Train
          </button>
        </span>
      </div>
      <label class="order-row tick">
        <input type="checkbox" checked={state.orders.train} disabled={permits(state, training) !== true} onChange={() => send(training)} />
        Train champions by themselves in a session
      </label>
    </div>
  );
}
