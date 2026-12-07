/**
 * Development builds only (main.tsx guards it with `import.meta.env.DEV`, so
 * production compiles it out): `?shell=ghagsheblah` begins a new game on that
 * shell instead of Lilith, so `npm run measure -- --shell` can watch the glance
 * on any shell's ground (spec 06, The map).
 */
import { isShellId, type ShellId } from '../engine/engine';

/** The shell `?shell=` names, or Lilith without a shell of the ladder named. */
export function shellParam(search: string): ShellId {
  const named = new URLSearchParams(search).get('shell');
  return isShellId(named) ? named : 'lilith';
}
