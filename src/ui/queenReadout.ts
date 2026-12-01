/** The Queen row's readouts as text, shared by the Queen row and the Inspector. Pure. */
import { fmt, type Num } from '../engine/num';
import { queenCost, queenEffect, type GameState, type QueenItem, type QueenItemInfo } from '../engine/engine';

/** An item's readout, `Starting kit · 2 · 30`; an item at its cap shows no cost. Costs round up, so never below what they take. */
export function queenReadout(state: GameState, { item, label }: QueenItemInfo): string {
  const level = `${label} · ${state.queen[item] ?? 0}`;
  const next = queenCost(state, item);
  return next === null ? level : `${level} · ${fmt(next.ceil())}`;
}

/**
 * Each item's effect line, given its effect at the levels held. The
 * multiplier is a small factor (×1.25, ×1.5), which `fmt` would truncate to
 * a whole number, so it prints as the number itself.
 */
const EFFECT_LINES: Record<QueenItem, (effect: Num) => string> = {
  startingHoney: (e) => `each new hive opens with ${fmt(e)} honey`,
  multiplier: (e) => `honey at the Heart ×${e.toNumber()}`,
  conquest: (e) => `diverted qi counts ×${e.toNumber()} against resistance`,
  conduit: (e) => `+${fmt(e)} Conduit in every hive`,
  kit: (e) => `${fmt(e)} ring-1 cells open in each new hive`,
};

/** What `item` does at the levels held: the Inspector's effect line. */
export const queenEffectLine = (state: GameState, item: QueenItem): string => EFFECT_LINES[item](queenEffect(state.queen, item));
