/**
 * A new game's first hive (philosophy, Disclosure; #668): what it begins
 * with, and how much of the hive's screen there is before its first session
 * has been played, during it and from then on. Read from what has been done
 * and stored nowhere. Pure.
 */
import { raise } from './buildings';
import type { BuildingKind, GameState } from './state';

/** What stands as a new game begins, so that its first session takes ground: the plain player raises both at once. */
const STANDS: readonly BuildingKind[] = ['armoury', 'lodge'];

/** `fresh` with what a new game begins with raised, out of the honey it begins with; as it is on any shell but the first. */
export const newGame = (fresh: GameState): GameState => (fresh.ladder.shell === 'propylaia' ? STANDS.reduce(raise, fresh) : fresh);

/**
 * How much of the hive's screen there is: `first`, before the first session,
 * the map, the Goal and how to begin; `playing`, in it, the bees and the
 * honey too; `all` from its end. All of it at once for a hive on another
 * shell, and for one that has raised anything itself.
 */
export type Stage = 'first' | 'playing' | 'all';

export function stageOf(state: GameState): Stage {
  if (state.history.length > 0 || state.ladder.defeats.length > 0 || state.ladder.shell !== 'propylaia') return 'all';
  if (Object.entries(state.buildings).some(([kind, { level }]) => level > (STANDS.includes(kind as BuildingKind) ? 1 : 0))) return 'all';
  return state.session.mode === 'tending' ? 'first' : 'playing';
}
