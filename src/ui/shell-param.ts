/**
 * Development builds only (main.tsx guards it with `import.meta.env.DEV`, so
 * production compiles it out): `?shell=ghagsheblah` begins a new game on that
 * shell instead of Propylaia, so `npm run measure -- --shell` can watch the glance
 * on any shell's ground (spec 06, The map); `?standing=armoury`
 * begins it with one standing (`npm run measure -- --armoury`, spec 04), and
 * `?standing=nurse` with nurses hatched (`--nurse`).
 */
import { isShellId, type GameState, type ShellId } from '../engine/engine';
import { siteFor } from '../pace/sites';

/** The nurse share `?standing=nurse` begins with, in whole percent: a fifth of the first brood hatched as nurses. */
const NURSES = 20;

/** The shell `?shell=` names, or Propylaia without a shell of the ladder named. */
export function shellParam(search: string): ShellId {
  const named = new URLSearchParams(search).get('shell');
  return isShellId(named) ? named : 'propylaia';
}

/**
 * A new game `fresh` as `?standing=armoury` begins it: one standing where
 * the plain player would place it (`siteFor`: a new game always holds a free
 * cell), so the map draws its mark from the first frame. `fresh` itself
 * without the parameter.
 */
export function standing(search: string, fresh: GameState): GameState {
  const named = new URLSearchParams(search).get('standing');
  if (named === 'nurse') return nursed(fresh);
  if (named !== 'armoury') return fresh;
  return { ...fresh, buildings: { ...fresh.buildings, [siteFor(fresh)!]: 'armoury' }, hive: { ...fresh.hive, deployed: { ...fresh.hive.deployed, armoury: fresh.hive.deployed.armoury + 1 } } };
}

/**
 * A new game `fresh` as `?standing=nurse` begins it: `NURSES`% of the first
 * brood's whole bees kept as nurses, taken from the workers, so the Heart
 * draws them from the first frame. No nursery stands, so the first second's
 * play sends them back: it is for measuring the marks alone.
 */
function nursed(fresh: GameState): GameState {
  return { ...fresh, hive: { ...fresh.hive, nurses: Math.floor((Math.floor(fresh.hive.brood) * NURSES) / 100) } };
}
