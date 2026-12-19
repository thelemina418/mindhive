/**
 * A running session's readings (ADR 0024, #370; ADR 0025, Focus keeps the
 * panel, #386): the cells the hive has gained and lost since the focus
 * session began or the breather was taken, counted as the return report
 * will count them (`reportStart`), and how far the session has run of its
 * length. The full tally is the return report's. The UI only renders them.
 * Pure.
 */
import { elapsedSeconds } from './focus';
import { reportStart } from './report';
import type { GameState } from './state';

/**
 * The cells the hive has taken and lost since the session began (a focus
 * session or a breather; `state.session.from`): the short reading
 * beside the session's clock (ADR 0025, Focus keeps the panel). Both 0 in
 * tending and in a session from a save that kept no start.
 */
export function sessionCells(state: GameState): { readonly gained: number; readonly lost: number } {
  const now = reportStart(state);
  const from = state.session.from ?? now;
  return { gained: now.cellsTaken - from.cellsTaken, lost: now.cellsLost - from.cellsLost };
}

/**
 * How far the session has run of its length, from 0 to 1: a planned focus
 * session's running time over its plan, full from the plan on (overrun); a
 * breather's time over its length. Null where there is no length to run: an
 * untimed session, and tending.
 */
export function sessionRun(state: GameState): number | null {
  const s = state.session;
  if (s.mode === 'focus') return s.minutes === null ? null : Math.min(1, elapsedSeconds(state) / (s.minutes * 60));
  if (s.mode === 'breather' && state.breather) return state.breather.length > 0 ? Math.min(1, state.breather.elapsed / state.breather.length) : 1;
  return null;
}
