/**
 * The tutorial (spec 10, The cards; #507): four plain cards, one a rite, each
 * shown from when the player can first do it until they have. Which is shown is
 * read from what has been done, and stored nowhere, so a save past the first
 * sessions shows none. Hekate has no part in it (ADR 0042). Pure.
 */
import { fallen } from './front';
import type { GameState } from './state';

export type CardId = 'focus' | 'tend' | 'breather' | 'swarm';

/** After this many sessions a player who has taken no breather is not asked again. */
const ASKED = 5;

/** The card shown now, or null: in tending alone, so a session is never read over. */
export function cardShown(state: GameState): CardId | null {
  if (state.session.mode !== 'tending') return null;
  if (fallen(state) && state.ladder.defeats.length === 1) return 'swarm';
  const done = (kind: 'session' | 'breather') => state.history.filter((h) => h.kind === kind).length;
  const sessions = done('session');
  if (sessions === 0) return state.ladder.defeats.length === 0 ? 'focus' : null;
  if (sessions === 1) return 'tend';
  return state.banked !== null && done('breather') === 0 && sessions < ASKED ? 'breather' : null;
}
