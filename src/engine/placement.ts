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

/**
 * Places `variety` on `cell`, if it is free, the variety is available, and
 * `state`'s allowance has room for another of its planet, which its varieties share.
 */
export function place(state: AllowanceJudged, variety: Variety, cell: Hex): Hive {
  const { hive } = state;
  const { planet } = CATALOGUE[variety];
  if (!isFree(hive, cell) || remaining(state, planet) <= 0 || !availableVarieties(state, planet).includes(variety)) return hive;
  return { ...hive, contents: { ...hive.contents, [keyOf(cell)]: { kind: 'glyph', planet, variety } } };
}

/** How many sigils of `sigil` are on the hive now. */
export const placedSigils = (hive: Hive, sigil: SigilKind): number =>
  Object.values(hive.contents).filter((c) => c.kind === 'sigil' && c.sigil === sigil).length;

/** The hive's allowance of `sigil`; it has no levels, so it is the stored base alone. */
export const sigilAllowance = (hive: Hive, sigil: SigilKind): number => hive.allowance.sigils[sigil] ?? 0;

/** How many more sigils of `sigil` the hive's allowance lets the player place. */
export const remainingSigils = (state: { readonly hive: Hive }, sigil: SigilKind): number =>
  sigilAllowance(state.hive, sigil) - placedSigils(state.hive, sigil);

/** Places `sigil` on `cell`, if it is free and the hive's sigil allowance has room for another. */
export function placeSigil(hive: Hive, sigil: SigilKind, cell: Hex): Hive {
  if (!isFree(hive, cell) || remainingSigils({ hive }, sigil) <= 0) return hive;
  return { ...hive, contents: { ...hive.contents, [keyOf(cell)]: { kind: 'sigil', sigil } } };
}

export function move(hive: Hive, from: Hex, to: Hex): Hive {
  const content = hive.contents[keyOf(from)];
  if (!content || !isFree(hive, to)) return hive;
  const { [keyOf(from)]: _, ...rest } = hive.contents;
  return { ...hive, contents: { ...rest, [keyOf(to)]: content } };
}

/** Exchanges the contents of two different occupied cells; the allowance is untouched. */
export function swap(hive: Hive, a: Hex, b: Hex): Hive {
  const [ka, kb] = [keyOf(a), keyOf(b)];
  const [ca, cb] = [hive.contents[ka], hive.contents[kb]];
  if (!ca || !cb || ka === kb) return hive;
  return { ...hive, contents: { ...hive.contents, [ka]: cb, [kb]: ca } };
}

/** Takes the glyph off `cell`; it goes back to the allowance. */
export function remove(hive: Hive, cell: Hex): Hive {
  if (!hive.contents[keyOf(cell)]) return hive;
  const { [keyOf(cell)]: _, ...rest } = hive.contents;
  return { ...hive, contents: rest };
}
