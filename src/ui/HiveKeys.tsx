/**
 * The hive by keyboard (#524): while the hive screen is up, its keys act
 * wherever focus is on it. Each does what a control already does and asks
 * `permits` as that control does. None acts while a dialog is open, while
 * something is typed into, on a key a focused control has used (`useKeys`),
 * or with Ctrl, Alt or Meta held. The single keys can be turned off, on the
 * sheet that lists them (`KeySheet.tsx`) or in the Settings; the arrows stay.
 */
import { useLayoutEffect, useRef } from 'preact/hooks';
import type { Signal } from '@preact/signals';
import { aimInEffect, AIMS, buildingsHere, hasPollen, isAimed, permits, shellOf, showsHeroes, showsWalls, slotReadouts, type Action, type GameState, type HeroId } from '../engine/engine';
import { centreOf } from './geometry';
import { nextStop, stopsOf, type KeyAct } from './hiveKeys';
import { beelineTo } from './Inspector';
import { focusCell } from './mapKeys';
import { cellAt, glideTo, navigatorOf } from './mapNavigation';
import { sender } from './send';
import { ordersWork } from './WorksRail';
import { controlsIn, walkControls } from './panelKeys';
import type { View } from './App';
import { useKeys } from './useKeys';
import { FIT, zoomAt, type Viewport } from './viewport';

export interface HiveKeysProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  viewport: Signal<Viewport>;
  /** The cell the Inspector reads, or null: what `b` draws the beeline to. */
  inspected: string | null;
  /** Goes to the Works beside the map with a cell selected (`WorksRail.tsx`). */
  onWork: (cell: string) => void;
  /** Asks whether to take down the Work on a cell. */
  onDown: (cell: string) => boolean;
  view: Signal<View>;
  /** Opens the Research screen, and the Hero's page. */
  onResearch: () => void;
  onHero: (hero: HeroId) => void;
}

/** Moves focus to the map's one stop in the tab order: the cell last focused, else the one selected, else the Heart. */
export const toMap = (): void => document.querySelector<SVGElement>('svg.map [data-cell][tabindex="0"]')?.focus();

/** Moves focus to the crossroads' first control. */
export const toCrossroads = (): void => document.querySelector<HTMLElement>('.crossroads-page button:not(:disabled)')?.focus();

/** What `ScreenKeys` answers for, on every screen. */
const ELSEWHERE: ReadonlySet<KeyAct['act']> = new Set(['places', 'screens', 'settings', 'crossroads', 'help', 'queen', 'oak', 'go', 'end', 'plan', 'breather']);

export function HiveKeys({ state, dispatch, now, viewport, inspected, onWork, onDown, view, onResearch, onHero }: HiveKeysProps) {
  const act = (does: KeyAct): boolean => {
    const map = document.querySelector('svg.map');
    const nav = navigatorOf(viewport);
    const send = sender(state, dispatch, now);
    const here = cellAt(document.activeElement);
    const panel = document.querySelector('.column .panel');
    const page = document.querySelector('.crossroads-page');
    if (ELSEWHERE.has(does.act)) return false;
    if (does.act === 'swap') {
      if (!state.second?.hive) return false;
      send({ type: 'swap' });
    } else if (does.act === 'research') {
      if (!hasPollen(shellOf(state))) return false;
      onResearch();
    } else if (does.act === 'hero') {
      if (!showsHeroes(state) || state.hero === null) return false;
      onHero(state.hero.id);
    } else if (does.act === 'aim') {
      if (panel === null) return false;
      const now = aimInEffect(state);
      const to = nextStop(AIMS.filter((aim) => aim === now || permits(state, { type: 'setAim', aim }) === true), now, does.back);
      if (to !== null && to !== now) send({ type: 'setAim', aim: to });
    } else if (does.act === 'thorns') {
      if (panel === null || !showsWalls(state)) return false;
      send({ type: 'setLimit', limit: state.orders.limit === 'thorns' ? null : 'thorns' });
    } else if (does.act === 'ability') {
      const slot = panel === null || !showsHeroes(state) ? undefined : slotReadouts(state)[does.nth];
      if (slot === undefined) return false;
      send({ type: 'setOff', ability: slot.ability, cell: isAimed(slot.ability) ? inspected : null });
    } else if (does.act === 'panel') {
      if (panel === null) return false; // Not at the crossroads (#650).
      if (panel.contains(document.activeElement)) toMap();
      else (stayed.current?.isConnected ? stayed.current : controlsIn(panel)[0])?.focus();
    } else if (does.act === 'map') {
      // Escape, with focus nowhere it leaves, is not this screen's.
      if (page !== null) view.value = 'hive';
      else if (here !== null) return false;
      requestAnimationFrame(toMap);
    } else if (does.act === 'walk' && [panel, page, document.querySelector('.works-rail')].some((at) => at !== null && walkControls(at, does.arrow))) return true;
    else if (does.act === 'walk' && page !== null) toCrossroads();
    else if (does.act === 'raise') {
      const building = buildingsHere(state)[does.nth];
      if (panel === null || building === undefined) return false;
      send({ type: 'raise', building });
    } else if (map === null || nav === null) return false;
    else if (does.act === 'walk') {
      // From no cell, the walk starts at the map's one stop in the tab order, and that cell takes the arrow.
      const stop = map.querySelector<SVGElement>('[data-cell][tabindex="0"]');
      if (here !== null || stop === null) return false;
      stop.focus();
      stop.dispatchEvent(new KeyboardEvent('keydown', { key: does.arrow, bubbles: true, cancelable: true }));
    } else if (does.act === 'zoom') glideTo(nav, zoomAt(nav.target ?? viewport.value, does.by, here === null ? null : centreOf(here), nav.frame));
    else if (does.act === 'fit') glideTo(nav, FIT);
    else if (does.act === 'jump') {
      const to = nextStop(stopsOf(state, does.to), here, does.back);
      if (to !== null) focusCell(map, to);
    } else if (inspected === null || !state.map.cells[inspected]) return true;
    else if (does.act === 'work') {
      if (ordersWork(state, inspected)) onWork(inspected);
    } else if (does.act === 'down') {
      onDown(inspected);
    } else {
      const { intent, may } = beelineTo(state, inspected);
      if (may) send(intent);
    }
    return true;
  };
  // The panel's control last focused, which `p` goes back to.
  const stayed = useRef<HTMLElement | null>(null);
  useKeys(state.keys, act);
  useLayoutEffect(() => {
    const onFocus = (e: FocusEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('.column .panel')) stayed.current = e.target;
    };
    document.addEventListener('focusin', onFocus);
    return () => document.removeEventListener('focusin', onFocus);
  }, []);
  return null;
}
