/** The zodiac's readouts as text, shared by the Zodiac tab and the Inspector. Signs in them are bare: the view asks for line glyphs (`textPresentation`). */
import { eq, fmt, fmtRate, lt, type Num } from '../engine/num';
import { decanCost, decanInfo, elementCost, PLANET_SYMBOL, purchaseGain, signCost, signInfo, signRectified, TUNING, type Decan, type GameState, type LevelledQi, type Purchase, type Sign, type SignInfo } from '../engine/engine';
import { ELEMENT_SYMBOL, percent } from './format';
import { gainLabel } from './preview';

/** A sign's glyph, as every sign in the Zodiac tab and the Inspector's readouts is written. */
export const signGlyph = (sign: Sign): string => signInfo(sign).symbol;

/** A cost as the tab shows it: rounded up to whole honey, so it is never shown below what it takes. */
export const cost = (c: Num): string => fmt(c.ceil());

/**
 * An open sign's readout, `♌ Leo · 3 · 879`; a sign with no cost yet shows no
 * cost. A rectified sign's level reads with what it counts for until the
 * swarm, `♌ Leo · 3 ×1.5 · 879` (#46): the level bought, and its cost, are unchanged.
 */
export function signReadout(state: GameState, sign: SignInfo): string {
  const counts = signRectified(state.hive, sign.name) ? ` ×${TUNING.rectified.sign}` : '';
  return withCost(state, sign, `${signLevel(state, sign)}${counts}`);
}

/**
 * An open sign's cell, `♌ Leo · 3 · 879` (spec 16): a rectified one's without
 * `×1.5`, which its mark and the Inspector carry. Its glyph and cost alone,
 * `♌ 879`, while the decan columns leave its cell no room for its name and
 * level beside its gain (#201): its label and the Inspector carry them.
 */
export const signCellReadout = (state: GameState, sign: SignInfo, full = true): string =>
  full ? withCost(state, sign, signLevel(state, sign)) : withCost(state, sign, signGlyph(sign.name), ' ');

/** An open sign's name and level, `♌ Leo · 3`. */
const signLevel = (state: GameState, sign: SignInfo): string => `${signGlyph(sign.name)} ${sign.name} · ${state.zodiac[sign.name] ?? 0}`;

/** ` · +4.1/s`, a purchase's gain in a focus session on this layout (#201), as a cell shows it after its cost; ` · ±0/s` for none. The map's per-cell gain reads the same (#204). */
export const gainCell = (state: GameState, purchase: Purchase): string => ` · ${gainLabel(purchaseGain(state, purchase))}`;

/** A purchase's gain as the Inspector reads it (#201): `+4.1 honey/s in focus on this layout`, or that it adds none. */
export function gainLine(state: GameState, purchase: Purchase): string {
  const gain = purchaseGain(state, purchase);
  if (eq(gain, 0)) return 'Adds no honey/s on this layout';
  return `${lt(gain, 0) ? '−' : '+'}${fmtRate(gain.abs())} honey/s in focus on this layout`;
}

/** `level` followed by the sign's next cost, after `between`, or alone while it has none. */
function withCost(state: GameState, sign: SignInfo, level: string, between = ' · '): string {
  const next = signCost(state, sign.name);
  return next === null ? level : `${level}${between}${cost(next)}`;
}

/** ` · ×2`, the levels the honey buys now (spec 10), or nothing when it buys none: the focus-only addition beside a price. */
export const affords = (count: number): string => (count > 0 ? ` · ×${count}` : '');

/** A decan's level and next cost, `3 · 6.99e7`. */
const decanLevelAndCost = (state: GameState, decan: Decan): string => `${state.decans[decan] ?? 0} · ${cost(decanCost(state, decan))}`;

/** A decan's full readout for the Inspector, `♈ II · ☉ · 3 · 6.99e7`: sign and decan, ruler, level and next cost. */
export function decanReadout(state: GameState, decan: Decan): string {
  const { sign, numeral, ruler } = decanInfo(decan);
  return `${signGlyph(sign)} ${numeral} · ${PLANET_SYMBOL[ruler]} · ${decanLevelAndCost(state, decan)}`;
}

/** A decan's cell, `☉ 3` (spec 16): its row names the sign, its column the decan and the Inspector its cost, so it reads its ruler and level. */
export const decanCellReadout = (state: GameState, decan: Decan): string => `${PLANET_SYMBOL[decanInfo(decan).ruler]} ${state.decans[decan] ?? 0}`;

/** An element level's name as the zodiac writes it: its element's symbol and name, `🜂 Fire`, or `Raw qi`, which has no symbol (spec 19). */
export const elementLabel = (element: LevelledQi): string => (element === 'Raw' ? 'Raw qi' : `${ELEMENT_SYMBOL[element]} ${element}`);

/** An element level's readout, `🜂 Fire · 3 · 205`: its name, level and next cost, as the Inspector shows it. */
export const elementReadout = (state: GameState, element: LevelledQi): string => `${elementLabel(element)} · ${state.elements[element] ?? 0} · ${cost(elementCost(state, element))}`;

/**
 * An element level's cell, `🜂 +4.1/s` or `Raw ±0/s`: its symbol (raw qi has
 * none, so its word) and the honey/s a level would add on this layout (#201),
 * what the choice turns on. Its level and cost are in its name and the Inspector.
 */
export const elementCellReadout = (state: GameState, element: LevelledQi): string =>
  `${element === 'Raw' ? 'Raw' : ELEMENT_SYMBOL[element]} ${gainLabel(purchaseGain(state, { kind: 'element', element }))}`;

/**
 * What `sign`'s modality does to qi of its element (#207), per level, for the
 * Inspector: `Fixed · 🜂 qi +25% a level, once per route`.
 */
export function modalityLine(sign: Sign): string {
  const { element, modality } = signInfo(sign);
  const symbol = ELEMENT_SYMBOL[element];
  const { generates, multiplies, keeps } = TUNING.zodiac.modality;
  if (modality === 'cardinal') return `Cardinal · each glyph tinting ${symbol} adds +${percent(generates)} of its route’s qi a level`;
  if (modality === 'fixed') return `Fixed · ${symbol} qi +${percent(multiplies)} a level, once per route`;
  return `Mutable · ${symbol} qi retinted keeps +${percent(keeps)} a level, and is drained less`;
}
