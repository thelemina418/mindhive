/**
 * The second hive (spec 09, The second hive; #602, #605). On the line over
 * the map, in every view, both hives stand as cells (`HiveSlots`), each in
 * the slot it keeps (#611): the one playing marked, the other pressed to change them about, which costs
 * nothing and the same press undoes. Beside them the way to the sheet that
 * sets the two side by side, larger, each pressed to play it, with the
 * choice of when they change places in a session. The slot is bought on the
 * Queen's sheet (`SlotRow`); bought and empty it is an open cell on the
 * line, which turns Plan to the hive that is to fill it (`Tree.tsx`).
 * `permits` answers for each.
 */
import { useSignal, type Signal } from '@preact/signals';
import { bees, fallen, isBanished, offersSlot, permits, playing, shellOf, slotPrice, swapped, toHeart, within, type Action, type GameState, type Intent, type SwapsAt } from '../engine/engine';
import { D, fmt } from '../engine/num';
import type { View } from './App';
import { span } from './format';
import { BeeMark, HoneyMark, JellyAmount } from './goodsArt';
import { HERO_NAMES } from './heroWords';
import { EmptyCell, HiveCell } from './HiveCell';
import { Modal } from './Modal';
import { sender } from './send';

const SWAP: Intent = { type: 'swap' };

/** The hive that plays and the other, each in the slot it keeps. */
const inSlots = <T,>(s: GameState, plays: T, other: T): readonly [T, T] => (s.second!.slot === 0 ? [plays, other] : [other, plays]);

export interface HiveSlotsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  view: Signal<View>;
  /** Whether Plan is for the hive that is to fill the empty slot. */
  second: Signal<boolean>;
  /** Turns Plan to it. */
  onSecond: () => void;
}

export function HiveSlots({ state: s, dispatch, now, view, second, onSecond }: HiveSlotsProps) {
  const open = useSignal(false);
  if (s.second === null) return null;
  const rests = s.second.hive === null ? null : playing(s, s.second.hive);
  const planning = rests === null && second.value && view.value === 'tree';
  const plays = (
    <button key={s.second.slot} type="button" class="slot" aria-pressed={!planning} aria-label={`The hive at ${within(shellOf(s))}, playing`} onClick={() => (second.value = false)}>
      <HiveCell state={s} />
    </button>
  );
  const other =
    rests === null ? (
      <button key={1 - s.second.slot} type="button" class="slot" aria-pressed={planning} aria-label="Plan a second hive" onClick={onSecond}>
        <EmptyCell />
      </button>
    ) : (
      <button key={1 - s.second.slot} type="button" class="slot" aria-pressed={false} aria-label={`Swap to the hive at ${within(shellOf(rests))}`} disabled={permits(s, SWAP) !== true} onClick={() => sender(s, dispatch, now)(SWAP)}>
        <HiveCell state={rests} />
      </button>
    );
  return (
    <span class="hive-slots" role="group" aria-label="Hives">
      {inSlots(s, plays, other)}
      {rests !== null && (
        <button type="button" class="more" aria-label="The two hives" aria-haspopup="dialog" onClick={() => (open.value = true)}>
          <svg viewBox="0 0 10 6" aria-hidden="true">
            <path d="M1 1l4 4 4-4" />
          </svg>
        </button>
      )}
      {open.value && rests !== null && <HivesSheet state={s} dispatch={dispatch} now={now} onClose={() => (open.value = false)} />}
    </span>
  );
}

/** Both hives side by side, each pressed to play it, and when they change places in a session. */
function HivesSheet({ state: s, dispatch, now, onClose }: Pick<HiveSlotsProps, 'state' | 'dispatch' | 'now'> & { onClose: () => void }) {
  const send = sender(s, dispatch, now);
  const may = permits(s, SWAP) === true;
  return (
    <Modal class="report-modal" card="report second-sheet" label="Two hives" kind="hives" onDismiss={onClose} opensOn=".second-close">
      <h2>Two hives</h2>
      <div class="second-pair">
        {inSlots(
          s,
          <Stands key="plays" state={s} on onPick={onClose} />,
          <Stands
            key="rests"
            state={swapped(s)}
            onPick={
              may
                ? () => {
                    send(SWAP);
                    onClose();
                  }
                : null
            }
          />,
        )}
      </div>
      <When at={s.second!.swapsAt} send={send} />
      <div class="report-actions">
        <button type="button" class="second-close" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/** One of the two hives as it stands, pressed to play it; `onPick` null where it can't be played now. */
function Stands({ state: s, on = false, onPick }: { state: GameState; on?: boolean; onPick: (() => void) | null }) {
  const shell = shellOf(s);
  const cells = Object.values(s.map.cells);
  const held = cells.filter((c) => c.side === 'hive').length;
  const far = toHeart(s);
  return (
    <button type="button" class="second-hive" aria-pressed={on} disabled={onPick === null} onClick={() => onPick?.()}>
      <span class="second-word">{on ? 'Playing' : 'At rest'}</span>
      <HiveCell state={s} />
      <b>{shell.name}</b>
      <span class="second-soft">{s.hero === null ? 'no Hero yet' : HERO_NAMES[s.hero.id]}</span>
      <span>{fallen(s) ? isBanished(shell) : `${far} ${far === 1 ? 'cell' : 'cells'} from its heart`}</span>
      <span>{`${held} of ${cells.length} cells`}</span>
      <span>
        <span class="goods-amount">
          {fmt(s.honey)}
          <HoneyMark />
        </span>{' '}
        <span class="goods-amount">
          {fmt(D(bees(s).total))}
          <BeeMark />
        </span>
        <span class="visually-hidden"> honey and bees</span>
      </span>
      <span class="second-soft">{`played ${span(s.hive.played)}`}</span>
    </button>
  );
}

const WHEN: readonly (readonly [SwapsAt, string])[] = [
  ['fall', 'when the heart falls'],
  ['last', 'once every cell is taken'],
];

/** When the other hive takes over in a session. */
function When({ at, send }: { at: SwapsAt; send: (intent: Intent) => void }) {
  return (
    <div class="second-when">
      <p id="second-when">In a session, swap</p>
      <span class="choice" role="group" aria-labelledby="second-when">
        {WHEN.map(([swapsAt, words]) => (
          <button key={swapsAt} type="button" aria-pressed={at === swapsAt} onClick={() => at !== swapsAt && send({ type: 'setSwapsAt', swapsAt })}>
            {words}
          </button>
        ))}
      </span>
    </div>
  );
}

/** The slot on the Queen's sheet, under the powers: its price, then the way to plan what fills it, then that it is held. */
export function SlotRow({ state: s, send, onPlan }: { state: GameState; send: (intent: Intent) => void; onPlan?: (() => void) | undefined }) {
  if (s.second === null && !offersSlot(s)) return null;
  const buy: Intent = { type: 'buySlot' };
  const price = slotPrice();
  return (
    <div class="tree-row slot-row" data-held={s.second !== null || undefined}>
      <span class="mark">
        <EmptyCell />
      </span>
      <span class="readout">
        <span class="name">Second hive</span>
        <span class="dot"> · </span>
        <span class="effect">Keep two and play one at a time. In a session the other takes over when a heart falls.</span>
      </span>
      {s.second === null ? (
        <button type="button" aria-label={`Second hive, ${price} royal jelly`} disabled={permits(s, buy) !== true} onClick={() => send(buy)}>
          <JellyAmount>{price}</JellyAmount>
        </button>
      ) : s.second.hive === null ? (
        <button type="button" onClick={onPlan}>
          Plan it
        </button>
      ) : (
        <span class="slot-held">held</span>
      )}
    </div>
  );
}
