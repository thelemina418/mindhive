/**
 * The session by keyboard (spec 02, Keys), on every screen: each key does what
 * the session's control does (`SessionBar.tsx`). One key begins focus on the
 * plan, and pauses and resumes it; ending, which can't be undone, asks Shift.
 */
import { permits, plannedBegin, type GameState, type Intent } from '../engine/engine';
import { mayOpen } from './BeginFocusDialog';
import type { KeyAct } from './hiveKeys';

/** The keys that are the session's. */
export type SessionAct = Extract<KeyAct['act'], 'go' | 'end' | 'plan' | 'breather'>;

/** What a session's key does now: an intent to send, `sheet` to open the Begin focus sheet, or null where its control isn't there or waits. */
export function sessionKey(state: GameState, act: SessionAct): Intent | 'sheet' | null {
  const { mode, paused } = state.session;
  const may = (intent: Intent): Intent | null => (permits(state, intent) === true ? intent : null);
  if (act === 'end') return mode === 'focus' ? may({ type: 'endFocus' }) : mode === 'breather' ? may({ type: 'endBreather' }) : null;
  if (act === 'breather') return may({ type: 'takeBreather' });
  if (act === 'go' && mode === 'focus') return may({ type: paused ? 'resume' : 'pause' });
  const planned = act === 'go' ? plannedBegin(state) : null;
  return planned !== null && planned !== undefined ? may({ type: 'beginFocus', ...planned }) : mayOpen(state) ? 'sheet' : null;
}
