/**
 * The line over the map (#504): at its left the two views of the hive, `Map`
 * and `Tree`, once a shell has fallen, and the aim (spec 04, Orders; #556),
 * chosen from its four in tending and read in a session, and on a shell that
 * sends surges whether the two arms stop at the thorns (#563); at its right what
 * stands at a glance, the front and the shell's unrest. The front reads how it goes (`frontWord`), and
 * while any cell of it is falling, how many and the time to the next, or,
 * stalled, the least that would move it (`unstall`; #525); the
 * unrest its steps and the surge coming, on a shell that sends surges, whose
 * cells it rings as it is pointed at. It keeps
 * its place and its height on both views and in every mode, so nothing under
 * it moves.
 */
import { useMemo } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { atThorns, aimInEffect, showsWalls, aimReadout, AIMS, unrestReadout, fallsIn, frontWord, permits, secondsAhead, strikePlanOf, unstall, waitsFor, type Action, type Aim, type GameState } from '../engine/engine';
import { inSession } from './MarkRow';
import { rowPointing } from './PanelRows';
import type { Pointing } from './pointing';
import { sender } from './send';
import { fallSpan, timer } from './format';
import type { View } from './App';
import { D, fmt } from '../engine/num';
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
}

/** The aim: its four words in one control, the beeline's there only once one is in effect; in a session the word alone. */
function AimChoice({ state: s, dispatch, now }: Pick<WatchProps, 'state' | 'dispatch' | 'now'>) {
  const send = sender(s, dispatch, now);
  const aim = aimInEffect(s);
  return (
    <label class="aim" data-row="aim">
      <span class="name">Aim</span>
      {inSession(s) ? (
        <b>{s.orders.halt && showsWalls(s) ? `${aim}, stops at thorns` : aim}</b>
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

/** Whether the soldiers and the melissae stop at the thorns, in tending: on, it is filled as every choice that is on. */
function Halt({ state: s, dispatch, now }: Pick<WatchProps, 'state' | 'dispatch' | 'now'>) {
  if (!showsWalls(s) || inSession(s)) return null;
  const { halt } = s.orders;
  return (
    <button type="button" class="halt" aria-label="Stop at the thorns, before taking what raises unrest" aria-pressed={halt} disabled={permits(s, { type: 'setHalt', on: !halt }) !== true} onClick={() => sender(s, dispatch, now)({ type: 'setHalt', on: !halt })}>
      Stop at thorns
    </button>
  );
}

export function Watch({ state: s, view, tree, dispatch, now, pointing }: WatchProps) {
  const falls = falling(s);
  const halted = atThorns(s);
  // Worked out once a second played, or as something is changed in tending: never on every frame.
  const mover = useMemo(() => moverWords(s), [s.hive.played, s.hive.trained, s.map, s.levels, s.buildings, s.orders, s.session.mode]);
  const unrest = unrestReadout(s);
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
          {at('tree', 'Tree')}
        </span>
      )}
      <AimChoice state={s} dispatch={dispatch} now={now} />
      <Halt state={s} dispatch={dispatch} now={now} />
      <div class="stands">
        <p data-slot="front">
          <b>{halted ? 'At the thorns' : frontWord(s)}</b>
          {falls !== null && <span>{` · ${falls.n} falling · next ${fallSpan(falls.next)}`}</span>}
          {falls === null && !halted && mover !== null && <span>{` · ${mover}`}</span>}
        </p>
        {unrest !== null && (
          <p data-slot="unrest" data-row="unrest">
            <b>{`Unrest ${unrest.unrest}`}</b>
            <span>{` · ${unrest.size === 1 ? 'a husk' : `${unrest.size} husks`} in ${timer(unrest.due)}, ${fmt(D(unrest.takes))} wax${unrest.size === 1 ? '' : ' each'}`}</span>
          </p>
        )}
      </div>
    </div>
  );
}
