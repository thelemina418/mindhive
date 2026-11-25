import type { Element } from '../engine/engine';

/** The alchemical symbol of each element, as tints and locks are written. */
export const ELEMENT_SYMBOL: Record<Element, string> = { Fire: '🜂', Water: '🜄', Air: '🜁', Earth: '🜃', Spirit: '🜀' };

/** Seconds as whole minutes, rounded, for display: the one minutes formatter of the UI. */
export const wholeMinutes = (seconds: number): number => Math.round(seconds / 60);

/** A share as a whole percentage, floored (with float slack, so 0.29 reads 29%) so a conquest is never shown done early. */
export const percent = (share: number): string => `${Math.floor(share * 100 + 1e-9)}%`;
