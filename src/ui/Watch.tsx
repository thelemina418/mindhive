/**
 * The line over the map (#504): at its left the two views of the hive, `Map`
 * and `Tree`, once a shell has fallen; at its right what stands at a glance,
 * the front and the shell's unrest. The front reads how it goes (`frontWord`), and
 * while any cell of it is falling, how many and the time to the next, or,
 * stalled, the least that would move it (`unstall`; #525); the
 * unrest its steps and the surge coming, on a shell that sends surges. It keeps
 * its place and its height on both views and in every mode, so nothing under
 * it moves.
 */
import { useMemo } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { unrestReadout, fallsIn, frontWord, secondsAhead, strikePlanOf, unstall, type GameState } from '../engine/engine';
import { fallTimer, timer } from './format';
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

export function Watch({ state: s, view, tree }: { state: GameState; view: Signal<View>; tree: boolean }) {
  const falls = falling(s);
  // Worked out once a second played, or as something is changed in tending: never on every frame.
  const mover = useMemo(() => moverWords(s), [s.hive.played, s.hive.trained, s.map, s.levels, s.buildings, s.orders, s.session.mode]);
  const unrest = unrestReadout(s);
  const at = (to: 'hive' | 'tree', name: string) => (
    <button type="button" aria-pressed={(view.value === 'tree') === (to === 'tree')} onClick={() => (view.value = to)}>
      {name}
    </button>
  );
  return (
    <div class="watch">
      {tree && (
        <span class="choice" role="group" aria-label="Hive view">
          {at('hive', 'Map')}
          {at('tree', 'Tree')}
        </span>
      )}
      <div class="stands">
        <p data-slot="front">
          <b>{frontWord(s)}</b>
          {falls !== null && <span>{` · ${falls.n} falling · next ${fallTimer(falls.next)}`}</span>}
          {falls === null && mover !== null && <span>{` · ${mover}`}</span>}
        </p>
        {unrest !== null && (
          <p data-slot="unrest">
            <b>{`Unrest ${unrest.unrest}`}</b>
            <span>{` · ${unrest.size === 1 ? 'a husk' : `${unrest.size} husks`} in ${timer(unrest.due)}`}</span>
          </p>
        )}
      </div>
    </div>
  );
}
