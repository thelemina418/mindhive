/**
 * The orders section (spec 04, Orders), first in the column's tending panel
 * (#322): the first screen's seventh thing. Each
 * order is a readout in `name · value · effect` form with its control: a −/+
 * pair for the caste mix (and its own for the nurses, once ♃ grants them), the three push words as one choice, the chosen
 * one inset, and the rally marker's readout alone: the marker is set from the
 * map, through the Inspector. Every control asks `permits`, so all are drawn disabled in
 * focus; the readouts stay live.
 */
import { ordersReadout, permits, PUSHES, SHARE_STEP, type Action, type GameState, type Intent, type OrderReadout } from '../engine/engine';
import { sender } from './send';

export interface OrdersProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** One order's readout line. */
function Readout({ r }: { r: OrderReadout }) {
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

/** An order's readout with its −/+ pair, each step asking `permits`: the caste mix's, and the nurses'. */
function StepRow({ r, s, send, caste, fewer, more }: { r: OrderReadout; s: GameState; send: (intent: Intent) => void; caste: string; fewer: Intent; more: Intent }) {
  return (
    <div class="order-row">
      <Readout r={r} />
      <span class="steps">
        <button type="button" aria-label={`Fewer ${caste}`} disabled={permits(s, fewer) !== true} onClick={() => send(fewer)}>
          −
        </button>
        <button type="button" aria-label={`More ${caste}`} disabled={permits(s, more) !== true} onClick={() => send(more)}>
          +
        </button>
      </span>
    </div>
  );
}

export function Orders({ state: s, dispatch, now }: OrdersProps) {
  const r = ordersReadout(s);
  const send = sender(s, dispatch, now);
  const soldierShare = (soldiers: number): Intent => ({ type: 'setCastes', soldiers });
  const nurseShare = (nurses: number): Intent => ({ type: 'setNurses', nurses });
  // The push words wait, as every order does, for the end of focus or a breather; the chosen one is inset.
  const pushWaits = permits(s, { type: 'setPush', push: s.orders.push === 'wide' ? 'heart' : 'wide' }) !== true;
  return (
    <section class="orders" aria-label="Orders">
      <h2 class="section-head">Orders</h2>
      <StepRow r={r.castes} s={s} send={send} caste="soldiers" fewer={soldierShare(s.orders.soldiers - SHARE_STEP)} more={soldierShare(s.orders.soldiers + SHARE_STEP)} />
      {r.nurses !== null && (
        <StepRow r={r.nurses} s={s} send={send} caste="nurses" fewer={nurseShare(s.orders.nurses - SHARE_STEP)} more={nurseShare(s.orders.nurses + SHARE_STEP)} />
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
