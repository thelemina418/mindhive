import { plannedBreather } from '../engine/engine';
import { wholeMinutes } from './format';

/**
 * The breather disclosure (#91), for the Begin focus sheet and the Focus panel:
 * `Banks a breather · ~N min` for a plan that will bank one, or `Banks a
 * breather after M min` for an untimed one not yet long enough. `minutes` is
 * the plan's length (null for untimed), `elapsed` the seconds run so far.
 * Nothing when the plan banks none.
 */
export function BreatherNote({ minutes, elapsed = 0 }: { minutes: number | null; elapsed?: number }) {
  const b = plannedBreather(minutes, elapsed);
  if (!b) return null;
  return <p class="breather-note">{'banks' in b ? `Banks a breather · ~${wholeMinutes(b.banks)} min` : `Banks a breather after ${wholeMinutes(b.after)} min`}</p>;
}
