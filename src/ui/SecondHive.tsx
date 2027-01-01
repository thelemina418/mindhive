/**
 * The hives among each other (spec 09, The second hive, The crossroads;
 * #602, #605, #648). At the left of the line over the hive screen the row of
 * places to be (`HiveSlots`): the crossroads by its own icon, then each hive
 * as a cell, in the slot it keeps (#611). A hive's cell opens its map, the one
 * at rest changing places with the other as it does, which costs nothing and
 * the same press undoes; a slot bought and empty is a cell plainly not
 * active, and opens the crossroads on the hive that is to fill it. One of
 * them is marked: where the player is. On the crossroads itself the two
 * stand again at its head (`Hives`), each pressed to plan it, with the choice
 * of when they change places in a session. The slot is bought
 * on the Queen's sheet, as an old comb (`OldComb`; #693). `permits` answers for each.
 */
import type { Signal } from '@preact/signals';
import { fallen, permits, playing, shellOf, showsComb, slotPrice, toHeart, within, type Action, type GameState, type Intent, type SwapsAt } from '../engine/engine';
import type { View } from './App';
import { JellyAmount } from './goodsArt';
import { HERO_NAMES } from './heroWords';
import { CrossroadsMark, EmptyCell, HiveCell } from './HiveCell';
import { sender } from './send';
import combRestored from './story/comb-restored.svg';
import oldComb from './story/old-comb.svg';
import { OLD_COMB } from './storyWords';

const SWAP: Intent = { type: 'swap' };

/** The hive that plays and the other, each in the slot it keeps. */
const inSlots = <T,>(s: GameState, plays: T, other: T): readonly [T, T] => (s.second!.slot === 0 ? [plays, other] : [other, plays]);

export interface HiveSlotsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  view: Signal<View>;
  /** Whether the crossroads are for the hive that is to fill the empty slot. */
  second: Signal<boolean>;
  /** Turns them to it. */
  onSecond: () => void;
}

export function HiveSlots({ state: s, dispatch, now, view, second, onSecond }: HiveSlotsProps) {
  const onMap = view.value !== 'crossroads';
  const rests = resting(s);
  const toMap = () => {
    second.value = false;
    view.value = 'hive';
  };
  const slot = s.second?.slot ?? 0;
  const plays = (
    <button key={slot} type="button" class="slot" aria-pressed={onMap} aria-label={`The hive at ${within(shellOf(s))}, playing`} onClick={toMap}>
      <HiveCell state={s} />
    </button>
  );
  const other =
    s.second === null ? null : rests === null ? (
      <button key={1 - slot} type="button" class="slot" aria-pressed={false} aria-label="Second hive, not begun" onClick={onSecond}>
        <EmptyCell />
      </button>
    ) : (
      <button
        key={1 - slot}
        type="button"
        class="slot"
        aria-pressed={false}
        aria-label={`Swap to the hive at ${within(shellOf(rests))}`}
        disabled={permits(s, SWAP) !== true}
        onClick={() => {
          sender(s, dispatch, now)(SWAP);
          toMap();
        }}
      >
        <HiveCell state={rests} />
      </button>
    );
  return (
    <span class="hive-slots" role="group" aria-label="Crossroads and hives">
      <button type="button" class="slot crossroads" aria-pressed={!onMap} aria-label="Crossroads" onClick={() => (view.value = 'crossroads')}>
        <CrossroadsMark ready={fallen(s) && permits(s, { type: 'swarm' }) === true} />
      </button>
      {other === null ? plays : inSlots(s, plays, other)}
    </span>
  );
}

/** The hive at rest as it would play; null with none. */
const resting = (s: GameState): GameState | null => (s.second?.hive ? playing(s, s.second.hive) : null);

/** At the crossroads' head, with a slot for a second hive: both, each pressed to plan it, and when they swap in a session. One hive alone needs no choosing. */
export function Hives({ state: s, send, second, onSecond, onFirst }: { state: GameState; send: (intent: Intent) => void; second: boolean; onSecond?: (() => void) | undefined; onFirst?: (() => void) | undefined }) {
  if (s.second === null) return null;
  const rests = resting(s);
  return (
    <div class="hives">
      <div class="hives-pick" role="group" aria-label="The hive planned">
        {inSlots(
          s,
          <Planned key="plays" state={s} on={!second} onPick={() => onFirst?.()} />,
          <Planned key="rests" state={rests} on={second} onPick={rests === null ? () => onSecond?.() : permits(s, SWAP) === true ? () => send(SWAP) : null} />,
        )}
      </div>
      {rests !== null && <When at={s.second.swapsAt} send={send} />}
    </div>
  );
}

/** One of the two at the crossroads' head: its cell, its shell, who leads it and how it stands; `state` null for the slot not filled, `onPick` null where it can't be turned to now. */
function Planned({ state: s, on, onPick }: { state: GameState | null; on: boolean; onPick: (() => void) | null }) {
  const far = s === null ? 0 : toHeart(s);
  return (
    <button type="button" class="planned" aria-pressed={on} disabled={onPick === null} onClick={() => onPick?.()}>
      {s === null ? <EmptyCell /> : <HiveCell state={s} />}
      <b>{s === null ? 'Second hive' : shellOf(s).name}</b> <span>{s === null ? 'not begun' : `${s.hero === null ? 'no Hero' : HERO_NAMES[s.hero.id]} · ${fallen(s) ? 'banished' : `${far} to its heart`}`}</span>
    </button>
  );
}

const WHEN: readonly (readonly [SwapsAt, string])[] = [
  ['fall', 'when the heart falls'],
  ['last', 'once every cell is taken'],
];

/** When the other hive takes over in a session. */
const When = ({ at, send }: { at: SwapsAt; send: (intent: Intent) => void }) => (
  <label class="hives-when">
    <span>In a session, swap</span>{' '}
    <select value={at} onChange={(e) => send({ type: 'setSwapsAt', swapsAt: (e.currentTarget as HTMLSelectElement).value as SwapsAt })}>
      {WHEN.map(([swapsAt, words]) => (
        <option key={swapsAt} value={swapsAt} selected={swapsAt === at}>
          {words}
        </option>
      ))}
    </select>
  </label>
);

/** The slot (#693), a row at the foot of the Queen's sheet, where all royal jelly is given: an old comb, torn, with what Hekate says of it, what it does and the way to restore it; bought, that it is whole. Nothing until it is first shown. */
export function OldComb({ state: s, onRestore }: { state: GameState; onRestore: () => void }) {
  const whole = s.second !== null;
  if (!whole && !showsComb(s)) return null;
  const price = slotPrice();
  return (
    <section class="old-comb" aria-labelledby="old-comb" data-held={whole || undefined}>
      <img src={whole ? combRestored : oldComb} alt={whole ? '' : OLD_COMB.shows} width={480} height={600} />
      <div>
        <h3 id="old-comb">The old comb</h3>
        {!whole && <p class="says">{OLD_COMB.says}</p>}
        <p>{whole ? 'Restored. It keeps your second hive.' : 'Keeps a second hive. You play one at a time, and in a session the other takes over when a heart falls.'}</p>
      </div>
      {!whole && (
        <button type="button" aria-label={`Restore the old comb, ${price} royal jelly`} disabled={permits(s, { type: 'buySlot' }) !== true} onClick={onRestore}>
          <JellyAmount>{price}</JellyAmount>
        </button>
      )}
    </section>
  );
}
