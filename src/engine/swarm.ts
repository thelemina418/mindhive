/**
 * The swarm (spec 06, Swarm): a tending action, offered once any shell has
 * fallen, that leaves the shell attempted now, fallen or standing, for the
 * bivouac. It clears the attempt (`attempt`) and keeps everything else. Pure.
 */
import { fallen } from './front';
import { rolls, toSeed } from './rng';
import { SHELLS, shellOf, type ShellId } from './shells';
import { attempt, type Defeat, type GameState, type Orders } from './state';
import { showsVows } from './vows';

/** Whether Swarm is offered: any defeat recorded, and not in the bivouac. */
export const showsSwarm = (state: GameState): boolean => state.ladder.defeats.length > 0 && state.bivouac === null;

/** Whether the swarm may be taken now, its cadence aside: `permits` adds the waits (tending, no report owed). */
export const maySwarm = showsSwarm;

/** The one line Swarm asks before leaving a shell that still stands (`Swarm · Gamaliel stands · no bounty`), or null from a fallen one, which it leaves at once. */
export const swarmAsks = (state: GameState): string | null => (fallen(state) ? null : `Swarm · ${shellOf(state).name} stands · no bounty`);

/** The next shell up: the one after the highest defeated, or the highest defeated when none is after it (Gha'agsheblah). */
export function nextUp(defeats: readonly Defeat[]): ShellId {
  const highest = Math.max(0, ...defeats.map((d) => SHELLS.findIndex((s) => s.id === d.shell)));
  return SHELLS[Math.min(highest + 1, SHELLS.length - 1)]!.id;
}

/** The seed of the next attempt's layout, derived purely from the last: the first roll of its generator. */
export const nextSeed = (seed: number): number => toSeed(rolls(seed)() * 2 ** 32);

/** `orders` with the rally marker cleared when its cell is not on `cells`. */
export const rallyOn = (orders: Orders, cells: GameState['map']['cells']): Orders =>
  orders.rally !== null && !Object.hasOwn(cells, orders.rally) ? { ...orders, rally: null } : orders;

/**
 * `state` swarmed: the attempt cleared, the vows it was bound to ended, and the
 * bivouac opened with the next shell up chosen, laid out from a seed derived
 * from the last, and no vows. Jelly, the ladder, habits, history, planet
 * time, the orders and the build plan's kinds are kept; tribute stops, as the
 * chosen shell stands. The Grimoire's Swarm appears, and its Vow with the
 * first bivouac to show the vows.
 */
export function swarm(state: GameState): GameState {
  if (!maySwarm(state)) return state;
  const shell = nextUp(state.ladder.defeats);
  const cleared = attempt(nextSeed(state.map.seed), shell);
  const { flagged } = state.grimoire;
  // The Swarm's entry, and the Vow's when this bivouac is the first to show the vows.
  const fresh = (showsVows(state) ? (['Swarm', 'Vow'] as const) : (['Swarm'] as const)).filter((c) => !flagged.includes(c));
  return {
    ...state,
    ...cleared,
    ladder: { ...state.ladder, shell },
    vows: [],
    bivouac: { shell, vows: [] },
    // Any planet holding no habit may take one in the bivouac: the record of planets held starts again.
    heldSinceBivouac: [],
    orders: rallyOn(state.orders, cleared.map.cells),
    buildPlan: { kinds: state.buildPlan.kinds, next: 0 },
    grimoire: fresh.length === 0 ? state.grimoire : { ...state.grimoire, flagged: [...flagged, ...fresh] },
  };
}
