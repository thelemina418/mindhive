/**
 * The line over the map (#504): at its left the two views of the hive, `Map`
 * and `Plan`, once a shell has fallen, both hives, once there is a
 * slot for a second (`HiveSlots`; #605), and the aim (spec 04, Orders; #556),
 * chosen from its four in tending and read in a session, and on a shell that
 * sends surges how far the two arms may raise its unrest (#563, #580): no
 * higher than it is, up to a number, or freely; at its right what
 * stands at a glance, the front and the shell's unrest. The front reads how it goes (`frontWord`), and
 * while any cell of it is falling, how many and the time to the next, or,
 * stalled, the least that would move it (`unstall`; #525); the
 * unrest is three marks with their numbers, its steps, the time to the surge
 * coming in a ring that fills, and what each husk of it takes, with how many
 * come (`unrestArt.tsx`), in words for a screen reader; pointed at, it rings
 * the cells that surge would strike. It keeps
 * its place and its height in every mode, so nothing under it moves. On the
 * Tree all of that is gone, for it is about the map: the two views keep their
 * place, and the page's title stands beside them (#591).
 */
import { useMemo } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { atLimit, aimInEffect, showsWalls, aimReadout, AIMS, unrestReadout, unrestTop, fallsIn, frontWord, permits, secondsAhead, strikePlanOf, unstall, waitsFor, type Action, type Aim, type GameState, type Limit } from '../engine/engine';
import { inSession } from './MarkRow';
import { rowPointing } from './PanelRows';
import type { Pointing } from './pointing';
import { HiveSlots } from './SecondHive';
import { sender } from './send';
import { fallSpan, timer } from './format';
import type { View } from './App';
import { D, fmt } from '../engine/num';
import { HuskSign, SurgeSign, UnrestSign, UnrestMark } from './unrestArt';
import { capitalise, ONE } from './words';

/** How many cells of the front are falling, and the real seconds to the first of them; null with none. */
export function falling(state: GameState): { readonly n: number; readonly next: number } | null {
  const times = strikePlanOf(state).front.flatMap((c) => {
    const s = c.strike + c.magic > c.recovery ? fallsIn(state.map.cells[c.key]!.hold.toNumber(), c.strike + c.magic, c.recovery) : null;
    return s === null ? [] : [s];
  });
  return times.length === 0 ? null : { n: times.length, next: secondsAhead(state, Math.min(...times)) };
}

/** What would move a stalled front, in words: `3 more melissae`, `raise the Shrine`, `raise the Armoury 2 levels`; null while it isn't stalled, a cell of it is falling, or nothing near would. */
export function moverWords(state: GameState): string | null {
  if (frontWord(state) !== 'Stalled') return null;
  const by = unstall(state);
  if (by === null) return null;
  if ('raise' in by) return `raise the ${capitalise(by.raise)}${by.levels > 1 ? ` ${by.levels} levels` : ''}`;
  return `${fmt(D(by.more))} more ${by.more === 1 ? ONE[by.caste] : by.caste}`;
}

export interface WatchProps {
  state: GameState;
  view: Signal<View>;
  /** Whether the Tree is a view yet. */
  tree: boolean;
  dispatch: (action: Action) => void;
  now: () => number;
  pointing: Pointing;
  /** Whether Plan is for the hive that is to fill the empty slot, and what turns it to that (#605). */
  second: Signal<boolean>;
  onSecond: () => void;
}

/** The limit on unrest after the aim, in a session: `, stops at thorns`, `, unrest to 16`; nothing without one. */
const limitWords = (s: GameState): string => {
  const { limit } = s.orders;
  return limit === null || !showsWalls(s) ? '' : limit === 'thorns' ? ', stops at thorns' : `, unrest to ${limit}`;
};

/** The aim: its four words in one control, the beeline's there only once one is in effect; in a session the word alone. */
function AimChoice({ state: s, dispatch, now }: Pick<WatchProps, 'state' | 'dispatch' | 'now'>) {
  const send = sender(s, dispatch, now);
  const aim = aimInEffect(s);
  return (
    <label class="aim" data-row="aim">
      <span class="name">Aim</span>
      {inSession(s) ? (
        <b>{`${aim}${limitWords(s)}`}</b>
      ) : (
        <select aria-label={`Aim · ${aimReadout(s).effect}`} value={aim} disabled={waitsFor(s, 'setAim') !== null} onChange={(e) => send({ type: 'setAim', aim: (e.currentTarget as HTMLSelectElement).value as Aim })}>
          {AIMS.map((a) => (
            <option key={a} value={a} selected={a === aim} disabled={a !== aim && permits(s, { type: 'setAim', aim: a }) !== true}>
              {a}
            </option>
          ))}
        </select>
      )}
    </label>
  );
}

/** The numbers a limit may be: from the shell's unrest now to the most its ground can bring it to, and the one set, wherever it is. */
export function limitsOf(state: GameState, now: number): readonly number[] {
  const { limit } = state.orders;
  const to = Array.from({ length: Math.max(0, unrestTop(state) - now) + 1 }, (_, i) => now + i);
  return typeof limit === 'number' && !to.includes(limit) ? [...to, limit].sort((a, b) => a - b) : to;
}

/** How far the soldiers and the melissae may raise unrest, in tending: one press to stop at the thorns, filled while they do, and beside it a number to go up to. */
function LimitChoice({ state: s, dispatch, now, unrest }: Pick<WatchProps, 'state' | 'dispatch' | 'now'> & { unrest: number }) {
  if (inSession(s)) return null;
  const send = sender(s, dispatch, now);
  const { limit } = s.orders;
  const stops = limit === 'thorns';
  const set = (to: Limit): void => send({ type: 'setLimit', limit: to });
  const shut = permits(s, { type: 'setLimit', limit: stops ? null : 'thorns' }) !== true;
  const option = (value: Limit, words: string) => (
    <option key={words} value={String(value)} selected={value === limit}>
      {words}
    </option>
  );
  return (
    <span class="limit" role="group" aria-label="Limit on unrest">
      <button type="button" aria-label="Stop at the thorns, before taking what raises unrest" aria-pressed={stops} disabled={shut} onClick={() => set(stops ? null : 'thorns')}>
        Stop at thorns
      </button>
      <select
        aria-label="Take what raises unrest, up to"
        value={String(limit)}
        disabled={shut}
        onChange={(e) => {
          const { value } = e.currentTarget as HTMLSelectElement;
          set(value === 'null' ? null : value === 'thorns' ? value : Number(value));
        }}
      >
        {option(null, 'any unrest')}
        {stops && option('thorns', `unrest at ${unrest}`)}
        {limitsOf(s, unrest).map((n) => option(n, `unrest to ${n}`))}
      </select>
    </span>
  );
}

export function Watch({ state: s, view, tree, dispatch, now, pointing, second, onSecond }: WatchProps) {
  const at = (to: 'hive' | 'tree', name: string) => (
    <button type="button" aria-pressed={(view.value === 'tree') === (to === 'tree')} onClick={() => (view.value = to)}>
      {name}
    </button>
  );
  return (
    <div class="watch" {...rowPointing(pointing)}>
      {tree && (
        <span class="choice" role="group" aria-label="Hive view">
          {at('hive', 'Map')}
          {at('tree', 'Plan')}
        </span>
      )}
      <HiveSlots state={s} dispatch={dispatch} now={now} view={view} second={second} onSecond={onSecond} />
      {view.value === 'tree' ? <h1 class="tree-title">{second.value ? 'Plan your second hive' : 'Plan your next hive'}</h1> : <OverMap state={s} dispatch={dispatch} now={now} />}
    </div>
  );
}

/** What is about the map: the aim and its limits, and what stands at a glance. */
function OverMap({ state: s, dispatch, now }: Pick<WatchProps, 'state' | 'dispatch' | 'now'>) {
  const falls = falling(s);
  const halted = atLimit(s);
  // Worked out once a second played, or as something is changed in tending: never on every frame.
  const mover = useMemo(() => moverWords(s), [s.hive.played, s.hive.trained, s.map, s.levels, s.buildings, s.orders, s.session.mode]);
  const unrest = unrestReadout(s);
  return (
    <>
      <AimChoice state={s} dispatch={dispatch} now={now} />
      {unrest !== null && <LimitChoice state={s} dispatch={dispatch} now={now} unrest={unrest.unrest} />}
      <div class="stands">
        <p data-slot="front">
          <b>{!halted ? frontWord(s) : s.orders.limit === 'thorns' ? 'At the thorns' : 'At the limit'}</b>
          {falls !== null && <span>{` · ${falls.n} falling · next ${fallSpan(falls.next)}`}</span>}
          {falls === null && !halted && mover !== null && <span>{` · ${mover}`}</span>}
        </p>
        {unrest !== null && (
          <p data-slot="unrest" data-row="unrest">
            <span class="visually-hidden">{`Unrest ${unrest.unrest} · ${unrest.size === 1 ? 'a husk' : `${unrest.size} husks`} in ${timer(unrest.due)}, ${fmt(D(unrest.takes))} wax${unrest.size === 1 ? '' : ' each'}`}</span>
            <span class="marks" aria-hidden="true">
              <b>
                <UnrestMark><UnrestSign /></UnrestMark>
                {unrest.unrest}
              </b>
              <span>
                <UnrestMark><SurgeSign through={unrest.through} /></UnrestMark>
                {timer(unrest.due)}
              </span>
              <span>
                <UnrestMark><HuskSign /></UnrestMark>
                {`${fmt(D(unrest.takes))} ×${unrest.size}`}
              </span>
            </span>
          </p>
        )}
      </div>
    </>
  );
}
