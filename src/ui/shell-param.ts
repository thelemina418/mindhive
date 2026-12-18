/**
 * Development builds only (main.tsx guards it with `import.meta.env.DEV`, so
 * production compiles it out): `?shell=ghagsheblah` begins a new game on that
 * shell instead of Propylaia, so `npm run measure -- --shell` can watch the glance
 * on any shell's ground (spec 06, The map); `?standing=spur` or
 * `?standing=nectary` begins it with one standing (`npm run measure --
 * --spur`, `--nectary`, spec 07), and `?standing=nurse` with nurses
 * hatched (`--nurse`).
 */
import { advance, isShellId, type GameState, type ShellId } from '../engine/engine';
import { siteFor } from '../pace/sites';

/** The nurse share `?standing=nurse` begins with, in whole percent: a fifth of the first brood hatched as nurses. */
const NURSES = 20;

/** The shell `?shell=` names, or Propylaia without a shell of the ladder named. */
export function shellParam(search: string): ShellId {
  const named = new URLSearchParams(search).get('shell');
  return isShellId(named) ? named : 'propylaia';
}

/** Each kind `?standing=` can name: the planet time that grants it, and how many seconds of play it may take to reach a site. */
const STANDING = {
  // ♂'s level 1: a spur's site is on the front from the start.
  spur: { planet: 'Mars', seconds: 1800, play: 0 },
  // ♀'s level 2: a fresh hive holds no deposit, so it plays on until one is beside a free held cell (at most two hours:
  // on Lilith's formation from seed 5, the first comes at 13 minutes; on Gha'agsheblah's from seed 1, at 58 minutes,
  // while from seed 5 none comes in the two hours and the hive begins with no nectary standing, #308).
  nectary: { planet: 'Venus', seconds: 5400, play: 7200 },
} as const;

/** The step the hive plays in while it looks for a site. */
const STEP = 10;

/**
 * A new game `fresh` as `?standing=spur` or `?standing=nectary` begins it:
 * the planet credited the time that grants the kind (♂ half an hour, ♀ an
 * hour and a half) and one standing where the plain player would place it
 * (`siteFor`), so the map draws its mark and its effect from the first
 * frame. A nectary's site needs a held deposit, which a fresh hive lacks, so
 * the hive is played forward until one has a site. A hand-made start no play
 * reaches in its first second; `fresh` itself without the parameter.
 */
export function standing(search: string, fresh: GameState): GameState {
  const kind = new URLSearchParams(search).get('standing');
  if (kind === 'nurse') return nursed(fresh);
  if (kind !== 'spur' && kind !== 'nectary') return fresh;
  const { planet, seconds, play } = STANDING[kind];
  let granted: GameState = { ...fresh, planetTime: { ...fresh.planetTime, [planet]: seconds } };
  for (let t = 0; t < play && siteFor(granted, kind) === null; t += STEP) granted = advance(granted, STEP, 'focus');
  const site = siteFor(granted, kind);
  if (site === null) return granted;
  return { ...granted, buildings: { ...granted.buildings, [site]: kind }, hive: { ...granted.hive, deployed: { ...granted.hive.deployed, [kind]: granted.hive.deployed[kind] + 1 } } };
}

/**
 * A new game `fresh` as `?standing=nurse` begins it: ♃ credited the three
 * hours that grant the nurse, a nurse share of `NURSES`%, and that share of
 * the first brood's whole bees hatched as nurses, taken from the workers, so
 * the Heart draws them from the first frame.
 */
function nursed(fresh: GameState): GameState {
  const nurseBrood = Math.floor((Math.floor(fresh.hive.brood) * NURSES) / 100);
  return { ...fresh, planetTime: { ...fresh.planetTime, Jupiter: 3 * 3600 }, orders: { ...fresh.orders, nurses: NURSES }, hive: { ...fresh.hive, nurseBrood } };
}
