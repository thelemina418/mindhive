/**
 * The Bees group (spec 04, The tended hive, Orders; ADR 0025, The panel is
 * rows of marks and bars; #383), first in the tending panel: the caste mix,
 * in marks and bars. One mix bar at its head (`MixBar`), then one row a
 * caste (`MarkRow`): its map mark, its name, a bar of its count against its
 * room, its count and its −/+ steps (the workers have none).
 *
 * Three orders are marks on the rows, each still a control with a name:
 *   the soldiers' share is stepped by the row's −/+; the bar is filled to
 *     the soldiers there are, faint on to the share asked for, and notched
 *     at what the front can use, with a small toggle after the name that
 *     stops the share at the notch;
 *   what a kept caste is hatched to is a tick on its bar, stepped along it
 *     (a slider), `all its room` at the bar's end;
 *   which kept caste is offered a new bee first is the `1st` tag after its
 *     name, moved by choosing the other's `2nd`.
 *
 * Every control asks `permits`, so all are drawn unavailable in focus; the
 * bars and counts stay live. Each caste's row names itself to the pointing
 * (`useRows`), so pointing at it rings its cells. `Readout` and `StepRow`
 * are the sentence rows the other groups still use.
 */
import { bees, casteReadout, KEPT, ordersReadout, permits, room, SHARE_STEP, showsNurses, waitsFor, wantOf, type Action, type GameState, type Intent, type Kept, type OrderReadout, type Want } from '../engine/engine';
import { Bar, MarkRow, share, Steps } from './MarkRow';
import { CasteMark, type Mark } from './CasteMark';
import { MixBar } from './MixBar';
import { useRows } from './PanelRows';
import type { Row } from './pointing';
import { sender } from './send';

export { CasteMark, type Mark } from './CasteMark';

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

const KEPT_MARK: Readonly<Record<Kept, Mark>> = { nurses: 'nurse', builders: 'builder' };

/** The stop the soldiers' toggle draws: a bar run up to the notch of their bar, the wedge over it. */
const STOP = (
  <svg class="line-mark solid" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M1 7.5H9V11.5H1ZM10.2 5.5H11.4V13.5H10.2ZM7.9 1H13.7L10.8 4.6Z" />
  </svg>
);

/** A kept caste's row: its count against its room with the hand moves, the tick of what it is hatched to, and, with both castes kept, which is offered a new bee first. */
function KeptRow({ s, send, caste, ranked }: { s: GameState; send: (intent: Intent) => void; caste: Kept; ranked: boolean }) {
  const c = casteReadout(s);
  const count = bees(s)[caste];
  const want = s.orders[caste];
  const roomFor = room(s)[caste];
  const move = (n: number): Intent => ({ type: 'moveBees', caste, bees: n });
  const first: Intent = { type: 'setFirst', caste };
  const isFirst = s.orders.first === caste;
  // The tick's last place is all the room, which follows the room as it grows; the places before it are numbers.
  const stepTo = (at: number): Want => (at >= roomFor ? 'all' : at);
  const onTick = (e: Event) => {
    const el = e.currentTarget as HTMLInputElement;
    const intent: Intent = { type: 'setWant', caste, want: stepTo(Number(el.value)) };
    if (permits(s, intent) === true) send(intent);
  };
  const name = c.kept[caste].name;
  return (
    <MarkRow
      row={caste}
      reads={[`${name} · ${count} · room ${roomFor}`, `hatched to ${c.wants[caste].value}`, ...(ranked ? [isFirst ? 'offered a new bee first' : 'offered a new bee second'] : [])].join(' · ')}
      mark={<CasteMark mark={KEPT_MARK[caste]} />}
      name={name}
      tag={
        ranked && (
          <button type="button" class="tag" aria-label={`Offer new bees to the ${caste} first`} aria-pressed={isFirst} disabled={waitsFor(s, 'setFirst') !== null} onClick={() => permits(s, first) === true && send(first)}>
            {isFirst ? '1st' : '2nd'}
          </button>
        )
      }
      bar={
        <Bar fill={share(count, roomFor)} tone={caste} end>
          <input
            type="range"
            class="tick-range"
            min={0}
            max={Math.max(1, roomFor)}
            step={1}
            value={wantOf(want, roomFor)}
            aria-label={`${name} hatched to`}
            aria-valuetext={c.wants[caste].value}
            disabled={waitsFor(s, 'setWant') !== null || roomFor === 0}
            onInput={onTick}
          />
        </Bar>
      }
      count={String(count)}
      of={`/ ${roomFor}`}
      steps={<Steps s={s} send={send} fewer={[`Fewer ${caste}`, move(-1)]} more={[`More ${caste}`, move(1)]} />}
    />
  );
}

export interface BeesProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Whether the nurses' row shows: once the page has disclosed it (#346); unnamed, while the hive has room for a nurse or keeps one. */
  nursing?: boolean;
}

export function Bees({ state: s, dispatch, now, nursing = showsNurses(s) }: BeesProps) {
  const r = ordersReadout(s);
  const c = casteReadout(s);
  const b = bees(s);
  const rooms = room(s);
  const send = sender(s, dispatch, now);
  const soldierShare = (soldiers: number): Intent => ({ type: 'setCastes', soldiers });
  const onlyUsable: Intent = { type: 'setOnlyUsable', onlyUsable: !s.orders.onlyUsable };
  // The soldiers' bar is the workers and soldiers together: the share is of them.
  const pool = b.workers + b.soldiers;
  return (
    <section class="group bees" aria-label="Bees">
      <h2 class="section-head">Bees</h2>
      <MixBar state={s} />
      <MarkRow
        row="soldiers"
        reads={`${r.castes.name} · ${r.castes.value} · ${r.castes.effect} · the front can use ${rooms.use}`}
        mark={<CasteMark mark="soldier" />}
        name="Soldiers"
        tag={
          <button type="button" class="tag" aria-label="No more soldiers than the front can use" aria-pressed={s.orders.onlyUsable} disabled={permits(s, onlyUsable) !== true} onClick={() => send(onlyUsable)}>
            {STOP}
          </button>
        }
        bar={<Bar fill={share(b.soldiers, pool)} asked={s.orders.soldiers / 100} notch={share(rooms.use, pool)} tone="soldiers" />}
        count={String(b.soldiers)}
        of={`${s.orders.soldiers}%`}
        steps={<Steps s={s} send={send} fewer={['Fewer soldiers', soldierShare(s.orders.soldiers - SHARE_STEP)]} more={['More soldiers', soldierShare(s.orders.soldiers + SHARE_STEP)]} />}
      />
      <MarkRow
        row="workers"
        reads={`${c.workers.name} · ${c.workers.value} · ${c.workers.effect}`}
        mark={<CasteMark mark="worker" />}
        name="Workers"
        bar={<Bar fill={share(b.workers, rooms.workers)} tone="workers" />}
        count={String(b.workers)}
        of={`/ ${rooms.workers}`}
      />
      {KEPT.filter((k) => k === 'builders' || nursing).map((k) => (
        <KeptRow key={k} s={s} send={send} caste={k} ranked={nursing} />
      ))}
    </section>
  );
}
