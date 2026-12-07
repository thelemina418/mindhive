/**
 * The orders panel (spec 04, Orders): the first screen's seventh thing. Each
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

export function Orders({ state: s, dispatch, now }: OrdersProps) {
  const r = ordersReadout(s);
  const send = sender(s, dispatch, now);
  const share = (soldiers: number): Intent => ({ type: 'setCastes', soldiers });
  const fewer = share(s.orders.soldiers - SHARE_STEP);
  const more = share(s.orders.soldiers + SHARE_STEP);
  const nursing = (nurses: number): Intent => ({ type: 'setNurses', nurses });
  const fewerNurses = nursing(s.orders.nurses - SHARE_STEP);
  const moreNurses = nursing(s.orders.nurses + SHARE_STEP);  // The push words wait, as every order does, for the end of focus or a breather; the chosen one is inset.
  const pushWaits = permits(s, { type: 'setPush', push: s.orders.push === 'wide' ? 'heart' : 'wide' }) !== true;
  return (
    <section class="orders" aria-label="Orders">
      <div class="order-row">
        <Readout r={r.castes} />
        <span class="steps">
          <button type="button" aria-label="Fewer soldiers" disabled={permits(s, fewer) !== true} onClick={() => send(fewer)}>
            −
          </button>
          <button type="button" aria-label="More soldiers" disabled={permits(s, more) !== true} onClick={() => send(more)}>
            +
          </button>
        </span>
      </div>
      {r.nurses !== null && (
        <div class="order-row">
          <Readout r={r.nurses} />
          <span class="steps">
            <button type="button" aria-label="Fewer nurses" disabled={permits(s, fewerNurses) !== true} onClick={() => send(fewerNurses)}>
              −
            </button>
            <button type="button" aria-label="More nurses" disabled={permits(s, moreNurses) !== true} onClick={() => send(moreNurses)}>
              +
            </button>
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
