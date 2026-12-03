import { CATALOGUE, foundedHive, keyOf, PLANET_SYMBOL, type GameState, type Hive } from '../engine/engine';
import type { HeldMark } from './HeldGlyph';
import type { Picked } from './appProps';

/** The last hive `bivouacHive` gave, with what it was founded from. */
let lastFounded: { readonly from: Pick<GameState, 'hive' | 'queen' | 'unsealed'>; readonly hive: Hive } | null = null;

/**
 * The hive the bivouac's map draws, `foundedHive`, kept while what it depends
 * on is unchanged so each render draws the very same hive and what is derived
 * from it (`pathCells`) stays cached. In the bivouac the hive laid out (`hive`)
 * stands for the seed, swarm count and jelly paid it was generated from; the
 * Queen row and the unsealed planets furnish it.
 */
export function bivouacHive(s: GameState): Hive {
  const from = lastFounded?.from;
  if (lastFounded && from?.hive === s.hive && from.queen === s.queen && from.unsealed === s.unsealed) return lastFounded.hive;
  lastFounded = { from: { hive: s.hive, queen: s.queen, unsealed: s.unsealed }, hive: foundedHive(s) };
  return lastFounded.hive;
}

/** What a held hex shows: its planet's symbol and variety, or a sigil's mark and name. */
export function heldMark(s: GameState, held: Picked): HeldMark {
  if (held.from === 'allowance') return { symbol: PLANET_SYMBOL[CATALOGUE[held.variety].planet], name: held.variety };
  if (held.from === 'sigils') return { symbol: '◇', name: held.sigil };
  const content = s.hive.contents[keyOf(held.cell)];
  if (content?.kind === 'glyph') return { symbol: PLANET_SYMBOL[content.planet], name: content.variety };
  return { symbol: '◇', name: content?.kind === 'sigil' ? content.sigil : '' };
}
