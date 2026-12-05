/**
 * The Wards vow (spec 17, #197; GLOSSARY: Vow): one qliphah in each ring the
 * hive maps is warded, marked on the map, and takes diverted qi only while at
 * least two glyphs divert into it at once (`wardHolds`, read by the router).
 * Fulfilled, +1 permanent Conduit, counted by `conduitAllowance` (queen.ts)
 * rather than a hook, so `withConduit` keeps it. Imports only types from
 * vows.ts, which imports this.
 */
import { cellsWithin, keyOf, ring, type CellKey, type Hex, type Hive } from './hive';
import type { GameState } from './state';
import { TUNING } from './tuning';
import type { VowDef } from './vows';

/** A prime each ring's index is scaled by before the seed picks its ward, so rings of the same size don't ward the same place. */
const RING_SPREAD = 7919;

/**
 * `hive` with one qliphah warded in each ring out to its radius: an ordinary
 * one (no sanctum, no shell), chosen from the ring's in `cellsWithin` order
 * by the hive's seed, so each hive's wards stand elsewhere. A ring with no
 * ordinary qliphah has no ward.
 */
function warded(hive: Hive, state: GameState): Hive {
  const special = new Set<CellKey>([...Object.values(hive.sanctums), ...Object.values(hive.shells), ...Object.values(hive.signShells)]);
  const cells = { ...hive.cells };
  for (let r = 1; r <= hive.maxRadius; r++) {
    const ordinary = cellsWithin(r)
      .filter((c) => ring(c) === r)
      .map(keyOf)
      .filter((k) => !special.has(k) && cells[k]?.kind === 'sealed');
    if (ordinary.length === 0) continue;
    const k = ordinary[(state.seed + r * RING_SPREAD) % ordinary.length]!;
    const cell = cells[k];
    if (cell?.kind === 'sealed') cells[k] = { ...cell, ward: true };
  }
  return { ...hive, cells };
}

/** The warded qliphoth still standing, nearest the Heart first (in `cellsWithin` order). */
export const wardsOf = (hive: Hive): CellKey[] =>
  cellsWithin(hive.maxRadius)
    .filter((c) => isWarded(hive, c))
    .map(keyOf);

/** Whether the qliphah at `cell` is warded. */
export function isWarded(hive: Hive, cell: Hex): boolean {
  const c = hive.cells[keyOf(cell)];
  return c?.kind === 'sealed' && c.ward === true;
}

/**
 * Whether the ward at `cell` turns away the qi `diverting` glyphs divert into
 * it at once: only a warded qliphah, and only while fewer than
 * `TUNING.vows.Wards.glyphs` (two) divert.
 */
export const wardRefuses = (hive: Hive, cell: Hex, diverting: number): boolean => isWarded(hive, cell) && diverting < TUNING.vows.Wards.glyphs;

export const WARDS: VowDef = {
  id: 'Wards',
  hardship: 'one qliphah per ring takes diverted qi only from two glyphs at once',
  reward: '+1 permanent Conduit',
  effect: { founded: warded, actsOn: (state, cell) => isWarded(state.hive, cell) },
  fulfilled: {},
};
