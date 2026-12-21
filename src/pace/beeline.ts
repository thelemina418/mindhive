/**
 * The plain player's beeline (spec 02, The shells' demons; spec 04, The
 * beeline): it draws none but a tapped one (`shortestBeeline`) to a waking
 * Halphas, or to a waking Raum or Valefor when no Halphas is awake; the
 * nearest by the beeline's cells, ties by key. It draws it again only when
 * the demon it wants changes, and lets a beeline end by itself when its
 * demon falls. It places no decoy, and does nothing about a Vepar, an
 * Amdusias or a Vinea. Drawn first in each tending, before its talismans
 * (♂'s 3-point one stands beside the beeline's next cell).
 */
import { byKey, demonReadings, permits, shortestBeeline, type DemonKind, type GameState } from '../engine/engine';
import { act } from './cycle';

/** The kinds it draws a beeline to, in turn: a Halphas first, then a Raum or a Valefor. */
const WANTED: readonly (readonly DemonKind[])[] = [['halphas'], ['raum', 'valefor']];

/** The demon's cell the plain player wants its beeline to end on now, or null with none awake. */
export function beelineWanted(state: GameState): string | null {
  const readings = demonReadings(state).filter((d) => d.awake);
  for (const kinds of WANTED) {
    const reached = readings.flatMap((d) => {
      const chain = kinds.includes(d.kind) ? shortestBeeline(state, d.key) : null;
      return chain === null ? [] : [{ key: d.key, length: chain.length }];
    });
    const near = reached.sort((a, b) => a.length - b.length || byKey(a.key, b.key))[0];
    if (near !== undefined) return near.key;
  }
  return null;
}

/** `state` with the plain player's beeline drawn to the demon it wants (`beelineWanted`), unless one already ends there. */
export function drawBeeline(state: GameState, at: number): GameState {
  const to = beelineWanted(state);
  if (to === null || state.orders.beeline?.cells.at(-1) === to) return state;
  const beeline = shortestBeeline(state, to);
  return permits(state, { type: 'setBeeline', beeline }) === true ? act(state, { type: 'setBeeline', beeline, at }) : state;
}
