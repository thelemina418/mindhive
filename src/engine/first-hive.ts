/**
 * A new game's first hive (spec 10, The first hive; #668): what it begins
 * with. The whole of the hive's screen is there from the start. Pure.
 */
import { raise } from './buildings';
import { add } from './num';
import type { BuildingKind, GameState } from './state';

/** What stands as a new game begins, so that its first session takes ground whatever is bought before it. */
const STANDS: readonly BuildingKind[] = ['armoury', 'lodge'];

/** Honey given over what those cost, for three things to raise before the first session: the Heart, the Nursery, and a second level of any one. */
const GIVEN = 420;

/** `fresh` with what a new game begins with raised, out of the honey it begins with, and the honey given; as it is on any shell but the first. */
export const newGame = (fresh: GameState): GameState => {
  if (fresh.ladder.shell !== 'propylaia') return fresh;
  const stands = STANDS.reduce(raise, fresh);
  return { ...stands, honey: add(stands.honey, GIVEN) };
};
