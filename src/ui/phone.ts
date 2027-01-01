/**
 * A phone's screen (#640; `phone.css`): held upright, under 768 px, the hive screen is two,
 * the map and the hive's column, chosen from the bar at the foot
 * (`PhoneBar.tsx`) with the other screens, and a session shows the clock,
 * the map and what ends it. On its side (`phone-sideways.css`) it is the wide
 * window's screen made low, the hive's column beside the map. A wider window
 * has neither.
 */
import { signal, useSignal, type Signal } from '@preact/signals';
import { useLayoutEffect } from 'preact/hooks';
import type { GameState } from '../engine/engine';
import type { View } from './App';

/** Upright, as phone.css has it: no wider than a phone, whatever its keyboard leaves of the height. */
const UPRIGHT = '(max-width: 34.99rem), (max-width: 47.99rem) and (min-height: 30rem)';
/** On its side, as phone-sideways.css has it. */
const SIDEWAYS = '(min-width: 35rem) and (max-height: 29.99rem)';

const matches = (asked: string): Signal<boolean> => {
  const query = typeof globalThis.matchMedia === 'function' ? globalThis.matchMedia(asked) : null;
  const on = signal(query?.matches ?? false);
  query?.addEventListener?.('change', (e) => (on.value = e.matches));
  return on;
};

/** Whether the window is a phone's held upright. */
export const phone = matches(UPRIGHT);
/** Whether it is one on its side. */
export const sideways = matches(SIDEWAYS);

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
