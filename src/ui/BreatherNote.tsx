import type { plannedBreather } from '../engine/engine';
import { wholeMinutes } from './format';

/**
 * The breather disclosure (#91), in the Begin focus sheet only (spec 13):
 * `Banks a breather · ~N min` for a plan that will bank one, or `Banks a
 * breather after M min` for an untimed one not yet long enough, as
 * `plannedBreather` estimates it. Nothing when it banks none.
 */
export function BreatherNote({ breather: b }: { breather: ReturnType<typeof plannedBreather> }) {
  if (!b) return null;
  return <p class="breather-note">{'banks' in b ? `Banks a breather · ~${wholeMinutes(b.banks)} min` : `Banks a breather after ${wholeMinutes(b.after)} min`}</p>;
}
