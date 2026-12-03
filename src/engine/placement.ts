/**
 * Placing, moving and removing glyphs on the hive. Each returns the hive it is
 * given, unchanged, when the move is not allowed; the caller checks the mode.
 */
import { keyOf, ring, type Hex, type Hive, type Planet, type SigilKind, type Variety } from './hive';
import { CATALOGUE, type VarietyInfo } from './catalogue';
import { availableVarieties, planetAllowance, type AllowanceJudged } from './levels';

/** How many glyphs of `planet` are on the hive now. */
export const placedCount = (hive: Hive, planet: Planet): number =>
  Object.values(hive.contents).filter((c) => c.kind === 'glyph' && c.planet === planet).length;

/** How many more glyphs of `planet` the allowance lets the player place. */
export const remaining = (state: AllowanceJudged, planet: Planet): number =>
  planetAllowance(state, planet) - placedCount(state.hive, planet);

/** The catalogue entry of the glyph on `cell`, or undefined when no glyph is there. */
export function glyphAt(hive: Hive, cell: Hex): VarietyInfo | undefined {
  const content = hive.contents[keyOf(cell)];
  return content?.kind === 'glyph' ? CATALOGUE[content.variety] : undefined;
}

/** Whether `cell` is an open, empty cell within the arc's max radius: somewhere a glyph may go. */
export function isFree(hive: Hive, cell: Hex): boolean {
  const k = keyOf(cell);
  return hive.cells[k]?.kind === 'open' && ring(cell) <= hive.maxRadius && !hive.contents[k];
}

/** Whether a glyph of `variety` may be placed on `cell`: a free cell, its planet's allowance not spent, and the variety available. */
export function placeable(state: AllowanceJudged, variety: Variety, cell: Hex): boolean {
  const { planet } = CATALOGUE[variety];
  return isFree(state.hive, cell) && remaining(state, planet) > 0 && availableVarieties(state, planet).includes(variety);
}

/**
 * Places `variety` on `cell`, if it is free, the variety is available, and
 * `state`'s allowance has room for another of its planet, which its varieties share.
 */
export function place(state: AllowanceJudged, variety: Variety, cell: Hex): Hive {
  const { hive } = state;
  if (!placeable(state, variety, cell)) return hive;
  return { ...hive, contents: { ...hive.contents, [keyOf(cell)]: { kind: 'glyph', planet: CATALOGUE[variety].planet, variety } } };
}

/** How many sigils of `sigil` are on the hive now. */
export const placedSigils = (hive: Hive, sigil: SigilKind): number =>
  Object.values(hive.contents).filter((c) => c.kind === 'sigil' && c.sigil === sigil).length;

/** The hive's allowance of `sigil`; it has no levels, so it is the stored base alone. */
export const sigilAllowance = (hive: Hive, sigil: SigilKind): number => hive.allowance.sigils[sigil] ?? 0;

/** How many more sigils of `sigil` the hive's allowance lets the player place. */
export const remainingSigils = (state: { readonly hive: Hive }, sigil: SigilKind): number =>
  sigilAllowance(state.hive, sigil) - placedSigils(state.hive, sigil);

/** Whether a sigil of `sigil` may be placed on `cell`: a free cell, with its allowance not spent. */
export const sigilPlaceable = (hive: Hive, sigil: SigilKind, cell: Hex): boolean => isFree(hive, cell) && remainingSigils({ hive }, sigil) > 0;

/** Places `sigil` on `cell`, if it is free and the hive's sigil allowance has room for another. */
export function placeSigil(hive: Hive, sigil: SigilKind, cell: Hex): Hive {
  if (!sigilPlaceable(hive, sigil, cell)) return hive;
  return { ...hive, contents: { ...hive.contents, [keyOf(cell)]: { kind: 'sigil', sigil } } };
}

/** Whether what stands on `from` may move to `to`: something is there, and `to` is free. */
export const movable = (hive: Hive, from: Hex, to: Hex): boolean => !!hive.contents[keyOf(from)] && isFree(hive, to);

export function move(hive: Hive, from: Hex, to: Hex): Hive {
  const content = hive.contents[keyOf(from)];
  if (!content || !movable(hive, from, to)) return hive;
  const { [keyOf(from)]: _, ...rest } = hive.contents;
  return { ...hive, contents: { ...rest, [keyOf(to)]: content } };
}

/** Whether `a` and `b` may swap: two different cells, both occupied. */
export const swappable = (hive: Hive, a: Hex, b: Hex): boolean => keyOf(a) !== keyOf(b) && !!hive.contents[keyOf(a)] && !!hive.contents[keyOf(b)];

/** Exchanges the contents of two different occupied cells; the allowance is untouched. */
export function swap(hive: Hive, a: Hex, b: Hex): Hive {
  const [ka, kb] = [keyOf(a), keyOf(b)];
  const [ca, cb] = [hive.contents[ka], hive.contents[kb]];
  if (!ca || !cb || !swappable(hive, a, b)) return hive;
  return { ...hive, contents: { ...hive.contents, [ka]: cb, [kb]: ca } };
}

/** Whether `cell` holds something to take off. */
export const removable = (hive: Hive, cell: Hex): boolean => !!hive.contents[keyOf(cell)];

/** Takes the glyph off `cell`; it goes back to the allowance. */
export function remove(hive: Hive, cell: Hex): Hive {
  if (!removable(hive, cell)) return hive;
  const { [keyOf(cell)]: _, ...rest } = hive.contents;
  return { ...hive, contents: rest };
}
