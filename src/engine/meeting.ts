/**
 * Meetings (spec 07, Spirit): where Spirit forms. A meeting is a glyph or
 * Conduit that qi passes through, where the qi leaving the cell itself and
 * the qi leaving the occupied cells beside it carry Fire, Water, Air and Earth
 * between them. The Heart and stranded cells count for nothing: no qi leaves
 * them. All the qi leaving a meeting is Spirit (the router converts it).
 * Two third varieties stretch the rule: the qi leaving Kokab carries every
 * tint its walk has taken, and Levanah and the cells two steps from it in a
 * straight line count as beside each other. Tzedek, ♃'s third, widens a
 * meeting at it or beside it to it and every glyph beside it (`widened`).
 */
import { CATALOGUE, FOUR_ELEMENTS, type TintElement } from './catalogue';
import { along, DIRECTIONS, hexOf, keyOf, neighbours, type CellKey, type Hex, type Hive } from './hive';
import { glyphAt } from './placement';
import { gt, ZERO } from './num';
import type { HiveRates } from './routing';

/**
 * The cells a meeting at `c` reads: its six neighbours, then the cells two
 * steps away along each straight line when either end meets across (Levanah).
 */
function besideForMeetings(hive: Hive, c: Hex): Hex[] {
  const across = (x: Hex) => !!glyphAt(hive, x)?.meetsAcross;
  const far = DIRECTIONS.map((d) => along(c, d, 2)).filter((x) => across(c) || across(x));
  return [...neighbours(c), ...far];
}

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
    /** Every tint the walk has taken so far, which a gathering glyph (Kokab) carries on. */
    const taken = new Set<TintElement>();
    for (const c of cells) {
      const k = keyOf(c);
      const content = hive.contents[k];
      if (!content) continue;
      const info = content.kind === 'glyph' ? CATALOGUE[content.variety] : null;
      tint = info?.tint ?? tint;
      if (tint) taken.add(tint);
      const at = leaving.get(k) ?? new Set<TintElement>();
      leaving.set(k, at);
      for (const t of info?.gathers ? taken : tint ? [tint] : []) at.add(t);
    }
  }
  const meetings = new Set<CellKey>();
  for (const [k, own] of leaving) {
    const met = new Set(own);
    for (const n of besideForMeetings(hive, hexOf(k))) for (const t of leaving.get(keyOf(n)) ?? []) met.add(t);
    if (FOUR_ELEMENTS.every((e) => met.has(e))) meetings.add(k);
  }
  return meetings;
}

/**
 * The cells where the qi turns Spirit: the `meetings`, and, for each Tzedek
 * (`widens`) at a meeting or beside one, Tzedek and every glyph or Conduit
 * beside it. Only a true meeting widens, so a cell Tzedek widened widens
 * nothing further.
 */
export function widened(hive: Hive, meetings: ReadonlySet<CellKey>): ReadonlySet<CellKey> {
  const spirit = new Set(meetings);
  for (const [k, content] of Object.entries(hive.contents)) {
    if (content.kind !== 'glyph' || !CATALOGUE[content.variety].widens) continue;
    const around = neighbours(hexOf(k));
    if (!meetings.has(k) && !around.some((n) => meetings.has(keyOf(n)))) continue;
    spirit.add(k);
    for (const n of around) if (hive.contents[keyOf(n)]) spirit.add(keyOf(n));
  }
  return spirit;
}

/** Whether Spirit forms in a hive with these rates: some meeting has qi through it, or Spirit reaches the Heart. */
export const spiritForms = (rates: Pick<HiveRates, 'byCell' | 'spirit'>): boolean =>
  gt(rates.spirit, ZERO) || Object.values(rates.byCell).some((c) => c.meeting);
