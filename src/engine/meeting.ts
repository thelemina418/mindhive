/**
 * Meetings (spec 07, Spirit): where Spirit forms. A meeting is a glyph or
 * Conduit that qi passes through, where the qi leaving the cell itself and
 * the qi leaving the occupied cells beside it carry Fire, Water, Air and Earth
 * between them. The Heart and stranded cells count for nothing: no qi leaves
 * them. All the qi leaving a meeting is Spirit (the router converts it).
 */
import { CATALOGUE, FOUR_ELEMENTS, type TintElement } from './catalogue';
import { hexOf, keyOf, neighbours, type CellKey, type Hex, type Hive } from './hive';
import { gt, ZERO } from './num';
import type { HiveRates } from './routing';

/**
 * The meetings among the cells `walks` pass through, read in one pass: each
 * cell's own outgoing tints are decided first, from the glyphs' tints alone
 * (raw qi carries none), before any Spirit conversion. So meetings never feed
 * each other and the result doesn't depend on the order of the walks.
 */
export function meetingsOf(hive: Hive, walks: readonly { readonly cells: readonly Hex[] }[]): ReadonlySet<CellKey> {
  /** The tints of the qi leaving each cell any walk passes through, the Heart left out. */
  const leaving = new Map<CellKey, Set<TintElement>>();
  for (const { cells } of walks) {
    let tint: TintElement | null = null;
    for (const c of cells) {
      const k = keyOf(c);
      const content = hive.contents[k];
      if (!content) continue;
      if (content.kind === 'glyph') tint = CATALOGUE[content.variety].tint ?? tint;
      const at = leaving.get(k) ?? new Set<TintElement>();
      leaving.set(k, at);
      if (tint) at.add(tint);
    }
  }
  const meetings = new Set<CellKey>();
  for (const [k, own] of leaving) {
    const met = new Set(own);
    for (const n of neighbours(hexOf(k))) for (const t of leaving.get(keyOf(n)) ?? []) met.add(t);
    if (FOUR_ELEMENTS.every((e) => met.has(e))) meetings.add(k);
  }
  return meetings;
}


/** Whether Spirit forms in a hive with these rates: some meeting has qi through it, or Spirit reaches the Heart. */
export const spiritForms = (rates: Pick<HiveRates, 'byCell' | 'spirit'>): boolean =>
  gt(rates.spirit, ZERO) || Object.values(rates.byCell).some((c) => c.meeting);
