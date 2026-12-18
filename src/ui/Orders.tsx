/**
 * The orders section (spec 04, Orders), first in the column's tending panel
 * (#322): the first screen's seventh thing. Each
 * order is a readout in `name · value · effect` form with its control. The
 * caste mix (spec 04, The tended hive, Orders): a −/+ pair for the soldiers'
 * share and the tick box that keeps it to what the front can use, the
 * workers' count and room, and for each kept caste (the nurses once the hive
 * has room for one) a −/+ pair that moves bees by hand and a −/+ pair with
 * `all its room` for what it is hatched to, then which is offered a new bee
 * first. Then the three push words as one choice, the chosen one inset, and
 * the rally marker's readout alone: the marker is set from the map, through
 * the Inspector. Every control asks `permits`, so all are drawn disabled in
 * focus; the readouts stay live.
 */
import { casteReadout, KEPT, ordersReadout, permits, PUSHES, room, SHARE_STEP, showsNurses, waitsFor, type Action, type GameState, type Intent, type Kept, type OrderReadout, type Want } from '../engine/engine';
import { sender } from './send';

export interface OrdersProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Whether the nurses' rows show: once the page has disclosed them (#346); unnamed, while the hive has room for a nurse or keeps one. */
  nursing?: boolean;
}

/** One order's readout line. */
export function Readout({ r }: { r: OrderReadout }) {
  return (
    <p class="order">
      <span class="name">{r.name}</span> · <span class="value">{r.value}</span>
      {r.effect !== null && (
        <>
          {' · '}
          <span class="effect">{r.effect}</span>
        </>
      )}
    </p>
  );
}

/** An order's readout with its −/+ pair, each step asking `permits`, and any controls after it: `fewer` and `more` name the pair (`Fewer soldiers`). */
export function StepRow({ r, s, send, fewer, more, children }: { r: OrderReadout; s: GameState; send: (intent: Intent) => void; fewer: [string, Intent]; more: [string, Intent]; children?: preact.ComponentChildren }) {
  return (
    <div class="order-row">
      <Readout r={r} />
      <span class="steps">
        <button type="button" aria-label={fewer[0]} disabled={permits(s, fewer[1]) !== true} onClick={() => send(fewer[1])}>
          −
        </button>
        <button type="button" aria-label={more[0]} disabled={permits(s, more[1]) !== true} onClick={() => send(more[1])}>
          +
        </button>
        {children}
      </span>
    </div>
  );
}

/** What a kept caste would want one fewer or one more of: from all its room, one short of the room; past the room, refused by `permits`. */
const stepWant = (want: Want, roomFor: number, by: -1 | 1): Want => (want === 'all' ? (by < 0 ? roomFor - 1 : roomFor + 1) : want + by);

/** A kept caste's rows: its count and room with the hand moves, and what it is hatched to. */
function KeptRows({ s, send, caste }: { s: GameState; send: (intent: Intent) => void; caste: Kept }) {
  const c = casteReadout(s);
  const want = s.orders[caste];
  const roomFor = room(s)[caste];
  const move = (bees: number): Intent => ({ type: 'moveBees', caste, bees });
  const wanting = (w: Want): Intent => ({ type: 'setWant', caste, want: w });
  const all = wanting('all');
  return (
    <>
      <StepRow r={c.kept[caste]} s={s} send={send} fewer={[`Fewer ${caste}`, move(-1)]} more={[`More ${caste}`, move(1)]} />
      <StepRow r={c.wants[caste]} s={s} send={send} fewer={[`Hatch fewer ${caste}`, wanting(stepWant(want, roomFor, -1))]} more={[`Hatch more ${caste}`, wanting(stepWant(want, roomFor, 1))]}>
        {/* Pressed while it is the want, and drawn disabled, as every order is, while it waits. */}
        <button type="button" aria-pressed={want === 'all'} disabled={waitsFor(s, 'setWant') !== null || (want !== 'all' && permits(s, all) !== true)} onClick={() => send(all)}>
          all its room
        </button>
      </StepRow>
    </>
  );
}

export function Orders({ state: s, dispatch, now, nursing = showsNurses(s) }: OrdersProps) {
  const r = ordersReadout(s);
  const c = casteReadout(s);
  const send = sender(s, dispatch, now);
  const soldierShare = (soldiers: number): Intent => ({ type: 'setCastes', soldiers });
  const onlyUsable: Intent = { type: 'setOnlyUsable', onlyUsable: !s.orders.onlyUsable };
  // The push words wait, as every order does, for the end of focus or a breather; the chosen one is inset.
  const pushWaits = permits(s, { type: 'setPush', push: s.orders.push === 'wide' ? 'heart' : 'wide' }) !== true;
  const firstWaits = permits(s, { type: 'setFirst', caste: s.orders.first === 'nurses' ? 'builders' : 'nurses' }) !== true;
  return (
    <section class="orders" aria-label="Orders">
      <h2 class="section-head">Orders</h2>
      <StepRow r={r.castes} s={s} send={send} fewer={['Fewer soldiers', soldierShare(s.orders.soldiers - SHARE_STEP)]} more={['More soldiers', soldierShare(s.orders.soldiers + SHARE_STEP)]} />
      <label class="order-row tick">
        <input type="checkbox" checked={s.orders.onlyUsable} disabled={permits(s, onlyUsable) !== true} onChange={() => send(onlyUsable)} />
        No more soldiers than the front can use
      </label>
      <div class="order-row">
        <Readout r={c.workers} />
      </div>
      {KEPT.filter((k) => k === 'builders' || nursing).map((k) => (
        <KeptRows key={k} s={s} send={send} caste={k} />
      ))}
      {nursing && (
        <div class="order-row">
          <Readout r={c.first} />
          <span class="choice" role="group" aria-label="New bees">
            {KEPT.map((k) => (
              <button key={k} type="button" aria-pressed={s.orders.first === k} disabled={firstWaits} onClick={() => send({ type: 'setFirst', caste: k })}>
                {k}
              </button>
            ))}
          </span>
        </div>
      )}
      <div class="order-row">
        <Readout r={r.push} />
        <span class="choice" role="group" aria-label="Push">
          {PUSHES.map((push) => (
            <button key={push} type="button" aria-pressed={s.orders.push === push} disabled={pushWaits} onClick={() => send({ type: 'setPush', push })}>
              {push}
            </button>
          ))}
        </span>
      </div>
      <div class="order-row">
        <Readout r={r.rally} />
      </div>
    </section>
  );
}
