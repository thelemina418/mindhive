/** The zodiac's readouts as text, shared by the Zodiac tab and the Inspector. Signs in them are bare: the view asks for line glyphs (`textPresentation`). */
import { fmt, type Num } from '../engine/num';
import { decanCost, decanInfo, elementCost, PLANET_SYMBOL, signCost, signInfo, signRectified, TUNING, type Decan, type GameState, type LevelledQi, type Sign, type SignInfo } from '../engine/engine';
import { ELEMENT_SYMBOL } from './format';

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

/** An open sign's cell, `♌ Leo · 3 · 879` (spec 16): a rectified one's without `×1.5`, which its mark and the Inspector carry. */
export const signCellReadout = (state: GameState, sign: SignInfo): string => withCost(state, sign, signLevel(state, sign));

/** An open sign's name and level, `♌ Leo · 3`. */
const signLevel = (state: GameState, sign: SignInfo): string => `${signGlyph(sign.name)} ${sign.name} · ${state.zodiac[sign.name] ?? 0}`;

/** `level` followed by the sign's next cost, or alone while it has none. */
function withCost(state: GameState, sign: SignInfo, level: string): string {
  const next = signCost(state, sign.name);
  return next === null ? level : `${level} · ${cost(next)}`;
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

/** An element level's cell, `🜂 3` or `Raw 3`, as a decan's (spec 16): its symbol (raw qi has none, so its word) and level; the Inspector names it and its cost. */
export const elementCellReadout = (state: GameState, element: LevelledQi): string => `${element === 'Raw' ? 'Raw' : ELEMENT_SYMBOL[element]} ${state.elements[element] ?? 0}`;
