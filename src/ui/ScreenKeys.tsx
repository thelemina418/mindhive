/**
 * The keys that go somewhere (spec 02, Keys; #650), on every screen: round
 * the places on the line over the hive screen (the crossroads and each hive,
 * `HiveSlots`), round the screens on the top strip, to the crossroads, to the
 * map from the Almanac or the Grimoire, to the Queen's powers and the Oak, and
 * to the Settings; the session's (`sessionKeys.ts`); and the sheet that lists
 * every key (`KeySheet.tsx`). Each goes where its control goes, and only to what is
 * disclosed. The hive screen's own keys are `HiveKeys.tsx`'s.
 */
import type { Signal } from '@preact/signals';
import { permits, type Action, type GameState } from '../engine/engine';
import type { View } from './App';
import { reopenDraft, type BeginDraft } from './BeginFocusDialog';
import { toCrossroads, toMap } from './HiveKeys';
import { nextStop } from './hiveKeys';
import { KeySheet } from './KeySheet';
import { sender } from './send';
import { sessionKey } from './sessionKeys';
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
  /** The crossroads' sheets: the Queen's powers, and the Oak. */
  queen: Signal<boolean>;
  oak: Signal<boolean>;
  /** The Begin focus sheet's draft. */
  begin: Signal<BeginDraft | null>;
}

export function ScreenKeys({ state: s, dispatch, now, view, screen, tree, almanac, second, onSecond, open, settings, queen, oak, begin }: ScreenKeysProps) {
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
    else if (does.act === 'go' || does.act === 'end' || does.act === 'plan' || does.act === 'breather') {
      const to = sessionKey(s, does.act);
      if (to === null) return false;
      if (to === 'sheet') begin.value = reopenDraft(s, begin.value);
      else sender(s, dispatch, now)(to);
    } else if (does.act === 'queen' || does.act === 'oak') {
      if (!tree) return false;
      if (screen !== 'crossroads') goTo('crossroads');
      (does.act === 'queen' ? queen : oak).value = true;
    } else if (does.act === 'screens') {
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
  return <KeySheet state={s} dispatch={dispatch} now={now} tree={tree} almanac={almanac} open={open} />;
}
