/**
 * The keys that go somewhere (spec 02, Keys; #650), on every screen: round
 * the places on the line over the hive screen (the crossroads and each hive,
 * `HiveSlots`), round the screens on the top strip, to the crossroads, to the
 * map from the Almanac or the Grimoire, and to the Settings; and the sheet
 * that lists every key. Each goes where its control goes, and only to what is
 * disclosed. The hive screen's own keys are `HiveKeys.tsx`'s.
 */
import type { Signal } from '@preact/signals';
import { buildingsHere, hasPollen, permits, shellOf, type Action, type GameState } from '../engine/engine';
import type { View } from './App';
import { toCrossroads, toMap } from './HiveKeys';
import { nextStop } from './hiveKeys';
import { Modal } from './Modal';
import { sender } from './send';
import { useKeys } from './useKeys';

/** A stop on the line over the hive screen: the crossroads, the hive that plays, the one at rest, or the slot with none in it. */
type Place = 'crossroads' | 'plays' | 'rests' | 'empty';

/** The places there are to go to now, as the line draws them: the hive at rest only while the two may swap. */
function placesOf(s: GameState): readonly Place[] {
  if (s.second === null) return ['crossroads', 'plays'];
  const other: readonly Place[] = s.second.hive === null ? ['empty'] : permits(s, { type: 'swap' }) === true ? ['rests'] : [];
  return s.second.slot === 0 ? ['crossroads', 'plays', ...other] : ['crossroads', ...other, 'plays'];
}

export interface ScreenKeysProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  view: Signal<View>;
  /** The view on the screen, as far as it is disclosed. */
  screen: View;
  /** Whether the crossroads are a view yet, and the Almanac and the Grimoire screens. */
  tree: boolean;
  almanac: boolean;
  /** Whether the crossroads are for the hive that is to fill the empty slot, and what turns them to it. */
  second: Signal<boolean>;
  onSecond: () => void;
  /** Whether the sheet of keys is open, and the Settings. */
  open: Signal<boolean>;
  settings: Signal<boolean>;
}

export function ScreenKeys({ state: s, dispatch, now, view, screen, tree, almanac, second, onSecond, open, settings }: ScreenKeysProps) {
  /** Shows a view and gives it focus: the map's stop, the crossroads' first control, or the screen's own button. */
  const show = (to: View) => {
    view.value = to;
    requestAnimationFrame(to === 'hive' ? toMap : to === 'crossroads' ? toCrossroads : () => document.querySelector<HTMLElement>('.views [aria-pressed="true"]')?.focus());
  };
  const goTo = (place: Place) => {
    second.value = false;
    if (place === 'rests') sender(s, dispatch, now)({ type: 'swap' });
    if (place === 'empty') {
      onSecond();
      requestAnimationFrame(toCrossroads);
    } else show(place === 'crossroads' ? 'crossroads' : 'hive');
  };
  useKeys(s.keys, (does, key) => {
    if (does.act === 'help') open.value = true;
    else if (does.act === 'settings') settings.value = true;
    else if (does.act === 'screens') {
      if (!almanac) return false;
      show(nextStop<View>(['hive', 'almanac', 'grimoire'], screen === 'crossroads' ? 'hive' : screen, does.back)!);
    } else if (does.act === 'places') {
      if (!tree) return false;
      const at: Place | null = screen === 'hive' ? 'plays' : screen !== 'crossroads' ? null : second.value ? 'empty' : 'crossroads';
      goTo(nextStop(placesOf(s), at, does.back)!);
    } else if (does.act === 'crossroads') {
      if (!tree) return false;
      if (screen === 'crossroads') show('hive');
      else goTo('crossroads');
    } else if (does.act === 'map' && key !== 'Escape' && screen !== 'hive' && screen !== 'crossroads') show('hive');
    else return false;
    return true;
  });
  if (!open.value) return null;
  const close = () => (open.value = false);
  return (
    <Modal class="report-modal" card="report keys" label="Keys" kind="keys" onDismiss={close} opensOn=".keys-close">
      <h2>Keys</h2>
      <dl>
        {keyLines(s, tree, almanac).map(([keys, does]) => (
          <div key={does}>
            <dt>
              {keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </dt>
            <dd>{does}</dd>
          </div>
        ))}
      </dl>
      <div class="keys-foot">
        <button type="button" aria-pressed={s.keys} onClick={() => dispatch({ type: 'setKeys', on: !s.keys, at: now() })}>
          {`Single keys · ${s.keys ? 'on' : 'off'}`}
        </button>
        <button type="button" class="keys-close" onClick={close}>
          Close
        </button>
      </div>
    </Modal>
  );
}

/** Each key and what it does, as the sheet lists them: where they go first, then what they do on the hive screen. A digit for each building here. */
const keyLines = (s: GameState, tree: boolean, almanac: boolean): readonly (readonly [readonly string[], string])[] => [
  ...(tree ? [[['q'], 'Round the crossroads and the hives'] as const, [['c'], 'The crossroads, and back'] as const] : []),
  ...(almanac ? [[['e'], 'Round the Hive, the Almanac and the Grimoire'] as const] : []),
  [['m'], 'The map; from the crossroads Esc too'],
  [[','], 'The Settings'],
  [['←', '→', '↑', '↓'], 'Walk the map, the panel or the crossroads'],
  [['p'], 'To the panel, and back'],
  ...(hasPollen(shellOf(s)) ? [[['r'], 'Research'] as const] : []),
  ...(s.second?.hive ? [[['s'], 'Swap to the other hive, in tending'] as const] : []),
  [['Enter'], 'Keep the cell in the Inspector, or let it go'],
  [['h'], 'The Heart, then the hollow’s'],
  [['f'], 'The front, a cell a press'],
  [['d'], 'The hollow’s next demon'],
  [['Shift', ...(tree ? ['q'] : []), ...(almanac ? ['e'] : []), 'f', 'd'], 'The one before'],
  [['+', '-', '0'], 'Closer, further, the whole map'],
  [['b', 'w'], 'The beeline to a cell, or to its Works, in tending'],
  [['x', 'Del'], 'Take down the Work on a cell, once confirmed, in tending; a right click asks too'],
  [buildingsHere(s).map((_, i) => String(i + 1)), 'Raise a building, in the panel’s order, in tending'],
  [['?'], 'This list'],
];
