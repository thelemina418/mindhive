/**
 * A phone's screen (#640; `phone.css`): under 768 px the hive screen is two,
 * the map and the hive's column, chosen from the bar at the foot
 * (`PhoneBar.tsx`) with the other screens, and a session shows the clock,
 * the map and what ends it. A wider window has none of it.
 */
import { signal, useSignal, type Signal } from '@preact/signals';
import { useLayoutEffect } from 'preact/hooks';
import type { GameState } from '../engine/engine';
import type { View } from './App';

const NARROW = '(max-width: 47.99rem)';

/** Whether the window is a phone's, as phone.css has it. */
export const phone = signal(false);

const query = typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia(NARROW) : null;
if (query !== null) {
  phone.value = query.matches;
  query.addEventListener?.('change', (e) => (phone.value = e.matches));
}

/** The hive screen's two halves on a phone. */
export type Half = 'map' | 'hive';

export interface Halves {
  half: Signal<Half>;
  /** Whether the screen is a session's own: the clock and the whole map, with nothing to tend. */
  calm: boolean;
}

/** Which half is shown: UI state, never saved. A session or a breather begins on the map with no cell's card over it, wherever it was begun from. */
export function useHalves(s: GameState, screen: View, selected: Signal<string | null>): Halves {
  const half = useSignal<Half>('map');
  const plays = s.session.mode !== 'tending';
  useLayoutEffect(() => {
    if (!plays || !phone.value) return;
    half.value = 'map';
    selected.value = null;
  }, [plays]);
  return { half, calm: phone.value && plays && screen === 'hive' && half.value === 'map' };
}
