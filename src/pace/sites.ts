/**
 * The plain player's judgment of where a building goes (spec 04, The tended
 * hive, The plain player): the warmest free held cell that is no deposit
 * when one is free (its bees work at its cell's warmth, and it takes its
 * cell from the workers), ties toward the beeline's next cell while the aim
 * is the beeline (ADR 0025: under any other aim it has no effect), then by
 * key; never the Heart or the shell's heart, nor a cell a building stands or
 * a site is marked on. Every kind goes by the one rule.
 */
import { aimInEffect, beelineNext, byBeeline, HEART, heartOf, shellOf, warmthAt, warmthOf, type Buildings, type GameState } from '../engine/engine';

/** The buildings standing and the sites marked in `state`, as one map of cells taken. */
export const taken = (state: GameState): Buildings => ({ ...state.sites, ...state.buildings });

/** Where the plain player would place its next building, or null with no cell for it. Its ties go toward the beeline's next cell only while the aim in effect is `beeline`. */
export function siteFor(state: GameState): string | null {
  const shell = shellOf(state);
  const { cells } = state.map;
  const warmth = warmthOf(shell, cells, state.levels);
  const tie = byBeeline(shell, aimInEffect(state) === 'beeline' ? beelineNext(state) : null);
  const heart = heartOf(shell);
  const held = taken(state);
  return (
    Object.keys(cells)
      .filter((key) => key !== HEART && key !== heart && cells[key]!.side === 'hive' && held[key] === undefined)
      .sort((a, b) => cells[a]!.yield - cells[b]!.yield || warmthAt(warmth, b) - warmthAt(warmth, a) || tie(a, b))[0] ?? null
  );
}
