/**
 * Development builds only (main.tsx guards it with `import.meta.env.DEV`, so
 * production compiles it out): `?shell=ghagsheblah` begins a new game on that
 * shell instead of Lilith, so `npm run measure -- --shell` can watch the glance
 * on any shell's ground (spec 06, The map); `?standing=spur` begins it with a
 * spur standing (`npm run measure -- --spur`, spec 07).
 */
import { deploySite, isShellId, type GameState, type ShellId } from '../engine/engine';

/** The shell `?shell=` names, or Lilith without a shell of the ladder named. */
export function shellParam(search: string): ShellId {
  const named = new URLSearchParams(search).get('shell');
  return isShellId(named) ? named : 'lilith';
}

/**
 * A new game `fresh` as `?standing=spur` begins it: ♂ credited half an hour
 * (level 1, which grants the spur) and a spur standing where the hive would
 * deploy one, so the map draws its mark and its strike from the first frame.
 * A hand-made start no play reaches in its first second; `fresh` itself
 * without the parameter.
 */
export function standing(search: string, fresh: GameState): GameState {
  if (new URLSearchParams(search).get('standing') !== 'spur') return fresh;
  const granted: GameState = { ...fresh, planetTime: { ...fresh.planetTime, Mars: 1800 } };
  const site = deploySite(granted, 'spur');
  if (site === null) return granted;
  return { ...granted, buildings: { ...granted.buildings, [site]: 'spur' }, hive: { ...granted.hive, deployed: { ...granted.hive.deployed, spur: granted.hive.deployed.spur + 1 } } };
}
