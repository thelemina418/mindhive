import { ANCHOR_LABEL, isAnchor, PLANET_SYMBOL, type Element, type PathEnd } from '../engine/engine';

/** The alchemical symbol of each element, as tints and locks are written. */
export const ELEMENT_SYMBOL: Record<Element, string> = { Fire: '🜂', Water: '🜄', Air: '🜁', Earth: '🜃', Spirit: '🜀' };

/**
 * How copy names a path's end: a planet by its symbol, an anchor by its label
 * (`☉`, `Heart`, `ring 5`); with `the`, an anchor that takes the article
 * reads as one (`the Heart`, `the Supernals`, but `ring 5`).
 */
export function endLabel(end: PathEnd, the = false): string {
  if (!isAnchor(end)) return PLANET_SYMBOL[end];
  return the && end !== 'Malkuth' ? `the ${ANCHOR_LABEL[end]}` : ANCHOR_LABEL[end];
}

/** Seconds as whole minutes, rounded, for display: the one minutes formatter of the UI. */
export const wholeMinutes = (seconds: number): number => Math.round(seconds / 60);

/** Seconds as a span of time, to the minute: `40 min` under an hour, else `4h 10m`, or `14h` on the hour. */
export function span(seconds: number): string {
  const minutes = wholeMinutes(seconds);
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

/** Slack for float error when a share or multiplier is rounded to a whole percent or hundredth, so 0.1 × 100 never reads 11 rounded up, nor 0.29 × 100 read 28 floored. */
export const FLOAT_SLACK = 1e-9;

/** How many cells a bar has: the Conquest bar's and the Stone's. */
const BAR_CELLS = 10;

/** `▕█████░░░░░▏`: a share drawn as a bar of whole cells, floored (with float slack) so it is never shown full early. */
export function cellBar(share: number): string {
  const filled = Math.min(BAR_CELLS, Math.floor(share * BAR_CELLS + FLOAT_SLACK));
  return `▕${'█'.repeat(filled)}${'░'.repeat(BAR_CELLS - filled)}▏`;
}

/** A share as a whole percentage, floored (with float slack, so 0.29 reads 29%) so a conquest is never shown done early. */
export const percent = (share: number): string => `${Math.floor(share * 100 + FLOAT_SLACK)}%`;

/** A multiplier to hundredths, floored so it is never shown above what it gives: ×1.95, ×1. */
export const multiplierReadout = (x: number): string => `×${Math.floor(x * 100 + FLOAT_SLACK) / 100}`;

/** How many of a planet's five Dignity pips are filled: one per doubling of its hours this hive (1, 3, 7, 15, 31 h), none at none. */
export const dignityPips = (hours: number): number => (hours > 0 ? Math.min(5, Math.max(1, Math.ceil(Math.log2(1 + hours) - 1e-9))) : 0);
