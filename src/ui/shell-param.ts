/**
 * Development builds only (main.tsx guards it with `import.meta.env.DEV`, so
 * production compiles it out): `?shell=ghagsheblah` begins a new game on that
 * shell instead of Propylaia, so `npm run measure -- --shell` can watch the glance
 * on any shell's ground (spec 06, The map); `?standing=armoury`
 * begins it with one raised (`npm run measure`, spec 09), and
 * `?standing=nurse` with a nursery and two nurses too (`--nurse`).
 */
import { freeCell, isShellId, withNext, type GameState, type ShellId } from '../engine/engine';

/** The shell `?shell=` names, or Propylaia without a shell of the ladder named. */
export function shellParam(search: string): ShellId {
  const named = new URLSearchParams(search).get('shell');
  return isShellId(named) ? named : 'propylaia';
}

/** The nurses `?standing=nurse` begins with. */
const NURSES = 2;

/**
 * A new game `fresh` as `?standing=` begins it: `armoury` with one at level 1
 * where a first level stands (`freeCell`: a new game always holds a free
 * cell), so the map draws its mark from the first frame; `nurse` with that and
 * a nursery at level 1 with two nurses, taken from the workers, and two
 * wanted, so soldiers enough to strike are trained. Past Propylaia the
 * Armoury's Queen power stands at level 1 too, as her bounty buys it: with
 * none, nothing on Lilith's front is struck (#480).
 * `fresh` itself without the parameter.
 */
export function standing(search: string, fresh: GameState): GameState {
  const named = new URLSearchParams(search).get('standing');
  if (freeCell(fresh) === null) return fresh;
  if (named !== 'armoury' && named !== 'nurse') return fresh;
  const strong = fresh.ladder.shell === 'propylaia' ? fresh : { ...fresh, queen: { ...fresh.queen, Mars: 1 } };
  const armed = withNext(strong, 'armoury');
  if (named === 'armoury') return armed;
  const raised = withNext(armed, 'nursery');
  return { ...raised, orders: { ...raised.orders, wants: { ...raised.orders.wants, nurses: NURSES } }, hive: { ...raised.hive, trained: { ...raised.hive.trained, nurses: NURSES } } };
}
