/**
 * The Bees group (spec 04, The tended hive, Orders; ADR 0024, #368), first in
 * the tending panel: the caste mix. Each caste's row carries its map mark
 * (`CasteMark`) and reads `name · number · effect`, its name at the left and
 * its numbers at the right, before its control: a −/+ pair for the soldiers'
 * share and the tick box that keeps it to what the front can use, the
 * workers' count and room, and for each kept caste (the nurses once the hive
 * has room for one) a −/+ pair that moves bees by hand and, on the line
 * under it, a −/+ pair with `all its room` for what it is hatched to, then
 * which is offered a new bee first. Every control asks `permits`, so all are
 * drawn disabled in focus; the readouts stay live. Each caste's row names
 * itself to the pointing (`useRows`), so pointing at it rings its cells.
 */
import { casteReadout, KEPT, ordersReadout, permits, room, SHARE_STEP, showsNurses, waitsFor, type Action, type GameState, type Intent, type Kept, type OrderReadout, type Want } from '../engine/engine';
import { useRows } from './PanelRows';
import type { Row } from './pointing';
import { sender } from './send';

/** What a caste's mark is drawn as: the map's shapes (dance-floor.md, The map), and the champion's star. */
export type Mark = 'worker' | 'builder' | 'soldier' | 'nurse' | 'champion';

/** A star's outline on ten points about the centre. */
const STAR = Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 2.9 : 6.4;
  const a = -Math.PI / 2 + (i * Math.PI) / 5;
  return `${i ? 'L' : 'M'}${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`;
}).join('');

const MARKS: Readonly<Record<Mark, preact.JSX.Element>> = {
  worker: <circle r="4.6" />,
  builder: <path d="M0-5.8L5.8 0 0 5.8-5.8 0Z" />,
  soldier: <path d="M-4.6-5.1L6 0-4.6 5.1Z" />,
  nurse: <rect x="-4.4" y="-4.4" width="8.8" height="8.8" />,
  champion: <path d={`${STAR}Z`} />,
};

/** A caste's map mark, small, in paint with an ink outline: a worker a dot, a builder a diamond, a soldier a dart, a nurse a square. Drawn, never read out: the row's name says it. */
export function CasteMark({ mark }: { mark: Mark }) {
  return (
    <svg class="caste-mark" data-caste={mark} viewBox="-7 -7 14 14" aria-hidden="true">
      {MARKS[mark]}
    </svg>
  );
}

/** One readout line, `name · number · effect`: the name at the row's left, its mark before it, the numbers at its right. */
export function Readout({ r, mark }: { r: OrderReadout; mark?: Mark | undefined }) {
  return (
    <p class="order">
      <span class="name">
        {mark && <CasteMark mark={mark} />}
        {r.name}
      </span>
      <span class="sep"> · </span>
      <span class="reading">
        <span class="value">{r.value}</span>
        {r.effect !== null && (
          <>
            {' · '}
            <span class="effect">{r.effect}</span>
          </>
        )}
      </span>
    </p>
  );
}

interface StepRowProps {
  r: OrderReadout;
  s: GameState;
  send: (intent: Intent) => void;
  fewer: [string, Intent];
  more: [string, Intent];
  mark?: Mark;
  sub?: boolean;
  /** The row's name to the pointing (`pointing.ts`), when it acts on cells. */
  row?: Row;
  children?: preact.ComponentChildren;
}

/** A readout with its −/+ pair, each step asking `permits`, and any controls after it: `fewer` and `more` name the pair (`Fewer soldiers`). */
export function StepRow({ r, s, send, fewer, more, mark, sub, row, children }: StepRowProps) {
  const ring = useRows();
  return (
    <div class="order-row" data-sub={sub || undefined} {...ring(row)}>
      <Readout r={r} mark={mark} />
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

const KEPT_MARK: Readonly<Record<Kept, Mark>> = { nurses: 'nurse', builders: 'builder' };

/** A kept caste's rows: its count and room with the hand moves, and under it what it is hatched to. */
function KeptRows({ s, send, caste }: { s: GameState; send: (intent: Intent) => void; caste: Kept }) {
  const c = casteReadout(s);
  const want = s.orders[caste];
  const roomFor = room(s)[caste];
  const move = (bees: number): Intent => ({ type: 'moveBees', caste, bees });
  const wanting = (w: Want): Intent => ({ type: 'setWant', caste, want: w });
  const all = wanting('all');
  return (
    <>
      <StepRow r={c.kept[caste]} mark={KEPT_MARK[caste]} row={caste} s={s} send={send} fewer={[`Fewer ${caste}`, move(-1)]} more={[`More ${caste}`, move(1)]} />
      <StepRow sub r={c.wants[caste]} s={s} send={send} fewer={[`Hatch fewer ${caste}`, wanting(stepWant(want, roomFor, -1))]} more={[`Hatch more ${caste}`, wanting(stepWant(want, roomFor, 1))]}>
        {/* Pressed while it is the want, and drawn disabled, as every order is, while it waits. */}
        <button type="button" aria-label="all its room" aria-pressed={want === 'all'} disabled={waitsFor(s, 'setWant') !== null || (want !== 'all' && permits(s, all) !== true)} onClick={() => send(all)}>
          all
        </button>
      </StepRow>
    </>
  );
}

export interface BeesProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Whether the nurses' rows show: once the page has disclosed them (#346); unnamed, while the hive has room for a nurse or keeps one. */
  nursing?: boolean;
}

export function Bees({ state: s, dispatch, now, nursing = showsNurses(s) }: BeesProps) {
  const r = ordersReadout(s);
  const c = casteReadout(s);
  const send = sender(s, dispatch, now);
  const soldierShare = (soldiers: number): Intent => ({ type: 'setCastes', soldiers });
  const onlyUsable: Intent = { type: 'setOnlyUsable', onlyUsable: !s.orders.onlyUsable };
  const ring = useRows();
  const firstWaits = permits(s, { type: 'setFirst', caste: s.orders.first === 'nurses' ? 'builders' : 'nurses' }) !== true;
  return (
    <section class="group bees" aria-label="Bees">
      <h2 class="section-head">Bees</h2>
      <StepRow r={r.castes} mark="soldier" row="soldiers" s={s} send={send} fewer={['Fewer soldiers', soldierShare(s.orders.soldiers - SHARE_STEP)]} more={['More soldiers', soldierShare(s.orders.soldiers + SHARE_STEP)]} />
      <label class="order-row tick" data-sub>
        <input type="checkbox" checked={s.orders.onlyUsable} disabled={permits(s, onlyUsable) !== true} onChange={() => send(onlyUsable)} />
        No more soldiers than the front can use
      </label>
      <div class="order-row" {...ring('workers')}>
        <Readout r={c.workers} mark="worker" />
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
    </section>
  );
}
