import type { Element } from '../engine/engine';

/** The alchemical symbol of each element, as tints and locks are written. */
export const ELEMENT_SYMBOL: Record<Element, string> = { Fire: '🜂', Water: '🜄', Air: '🜁', Earth: '🜃' };

/** Seconds as whole minutes, rounded, for display: the one minutes formatter of the UI. */
export const wholeMinutes = (seconds: number): number => Math.round(seconds / 60);
