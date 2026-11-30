/** The zodiac's readouts as text, shared by the Zodiac tab and the Inspector. Signs in them are bare: the view asks for line glyphs (`textPresentation`). */
import { fmt, type Num } from '../engine/num';
import { decanCost, decanInfo, PLANET_SYMBOL, signCost, signInfo, signRectified, TUNING, type Decan, type GameState, type Sign, type SignInfo } from '../engine/engine';

/** A sign's glyph, as every sign in the Zodiac tab and the Inspector's readouts is written. */
export const signGlyph = (sign: Sign): string => signInfo(sign).symbol;

/** A cost as the tab shows it: rounded up to whole honey, so it is never shown below what it takes. */
const cost = (c: Num): string => fmt(c.ceil());

/**
 * An open sign's readout, `♌ Leo · 3 · 879`; a sign with no cost yet shows no
 * cost. A rectified sign's level reads with what it counts for until the
 * swarm, `♌ Leo · 3 ×1.5 · 879` (#46): the level bought, and its cost, are unchanged.
 */
export function signReadout(state: GameState, sign: SignInfo): string {
  const level = signLevelReadout(state, sign);
  const next = signCost(state, sign.name);
  return next === null ? level : `${level} · ${cost(next)}`;
}

/** An open sign's name and level, `♌ Leo · 3`, a rectified one's with what it counts for, `♌ Leo · 3 ×1.5`. */
function signLevelReadout(state: GameState, sign: SignInfo): string {
  const counts = signRectified(state.hive, sign.name) ? ` ×${TUNING.rectified.sign}` : '';
  return `${signGlyph(sign.name)} ${sign.name} · ${state.zodiac[sign.name] ?? 0}${counts}`;
}

/** ` · ×2`, the levels the honey buys now (spec 10), or nothing when it buys none. */
const affords = (count: number): string => (count > 0 ? ` · ×${count}` : '');

/** An open sign's row in the focus panel, `♌ Leo · 3 · ×2`: its level and the levels the honey buys now, no count when none. */
export const signCountReadout = (state: GameState, sign: SignInfo, count: number): string => `${signLevelReadout(state, sign)}${affords(count)}`;

/** A decan's cell in the focus panel, `☉ · 3 · ×2`: ruler, level and the levels the honey buys now. */
export const decanCountReadout = (state: GameState, decan: Decan, count: number): string =>
  `${PLANET_SYMBOL[decanInfo(decan).ruler]} · ${state.decans[decan] ?? 0}${affords(count)}`;

/** A decan's level and next cost, `3 · 6.99e7`. */
const decanLevelAndCost = (state: GameState, decan: Decan): string => `${state.decans[decan] ?? 0} · ${cost(decanCost(state, decan))}`;

/** A decan's full readout for the Inspector, `♈ II · ☉ · 3 · 6.99e7`: sign and decan, ruler, level and next cost. */
export function decanReadout(state: GameState, decan: Decan): string {
  const { sign, numeral, ruler } = decanInfo(decan);
  return `${signGlyph(sign)} ${numeral} · ${PLANET_SYMBOL[ruler]} · ${decanLevelAndCost(state, decan)}`;
}

/** A decan's cell, `☉ · 3 · 6.99e7`: its row names the sign and its column the decan, so it reads ruler, level and next cost. */
export const decanCellReadout = (state: GameState, decan: Decan): string => `${PLANET_SYMBOL[decanInfo(decan).ruler]} · ${decanLevelAndCost(state, decan)}`;
