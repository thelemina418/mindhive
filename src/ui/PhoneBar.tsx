/**
 * The bar at a phone's foot (#640): every screen a thumb away, the hive's in
 * two (`phone.ts`), the one shown under a bar of honey as on the strip. They
 * come as the strip's screens do: the first two with the panel, the
 * crossroads with the first fall, the rest after the first session.
 */
import type { Signal } from '@preact/signals';
import { fallen, hasUnseen, permits, stageOf, type GameState } from '../engine/engine';
import type { View } from './App';
import { CrossroadsMark } from './HiveCell';
import { phone, type Half } from './phone';

const CELL = 'M0,-50L43.3,-25V25L0,50L-43.3,25V-25Z';

/** A screen's mark: a black cell, as the crossroads' own, with what it is in paper. */
const Mark = ({ children }: { children: preact.ComponentChildren }) => (
  <svg class="hive-cell bar-mark" viewBox="-46 -53 92 106" aria-hidden="true" focusable="false">
    <path class="ground" d={CELL} />
    {children}
  </svg>
);

const MARKS = {
  map: (
    <Mark>
      <path class="paper" d="M-13,-30L0,-22.5V-7.5L-13,0L-26,-7.5V-22.5ZM13,-30L26,-22.5V-7.5L13,0L0,-7.5V-22.5Z M0,-6L13,1.5V16.5L0,24L-13,16.5V1.5Z" />
    </Mark>
  ),
  hive: (
    <Mark>
      <circle class="line" r="21" />
      <circle class="paper" r="8" />
    </Mark>
  ),
  almanac: (
    <Mark>
      <path class="paper" d="M12,-25A26,26 0 1 0 12,25A21,21 0 0 1 12,-25Z" />
    </Mark>
  ),
  grimoire: (
    <Mark>
      <path class="line" d="M0,-16V24M0,-16Q-12,-25 -27,-20V19Q-12,14 0,24Q12,14 27,19V-20Q12,-25 0,-16Z" />
    </Mark>
  ),
};

export interface PhoneBarProps {
  state: GameState;
  screen: View;
  view: Signal<View>;
  half: Signal<Half>;
  /** Whether the crossroads, and the Almanac and the Grimoire, are screens yet. */
  tree: boolean;
  almanac: boolean;
}

export function PhoneBar({ state: s, screen, view, half, tree, almanac }: PhoneBarProps) {
  if (!phone.value || stageOf(s) === 'first') return null;
  const to = (next: View, part: Half = half.value) => () => {
    half.value = part;
    view.value = next;
    globalThis.scrollTo?.(0, 0);
  };
  const tab = (name: string, on: boolean, mark: preact.JSX.Element, go: () => void, unseen = false) => (
    <button type="button" data-tab={name.toLowerCase()} aria-pressed={on} data-unseen={unseen || undefined} onClick={go}>
      {mark}
      <span>{name}</span>
    </button>
  );
  return (
    <nav class="phone-bar" aria-label="Screens" data-plays={s.session.mode !== 'tending' || undefined}>
      {tab('Map', screen === 'hive' && half.value === 'map', MARKS.map, to('hive', 'map'))}
      {tab('Hive', screen === 'hive' && half.value === 'hive', MARKS.hive, to('hive', 'hive'))}
      {tree && tab('Crossroads', screen === 'crossroads', <CrossroadsMark ready={fallen(s) && permits(s, { type: 'swarm' }) === true} />, to('crossroads'))}
      {almanac && tab('Almanac', screen === 'almanac', MARKS.almanac, to('almanac'))}
      {almanac && tab('Grimoire', screen === 'grimoire', MARKS.grimoire, to('grimoire'), hasUnseen(s))}
    </nav>
  );
}
