/**
 * The shell's classes of ground in words (spec 09, The two arms; GLOSSARY.md, Class,
 * Rating): what the Inspector's card, a cell's accessible name and the
 * Grimoire's page say, from the one table the rules read. Pure.
 */
import { classOf, hasMagic, TUNING, type CellClass, type Shell } from '../engine/engine';
import { capitalise } from './words';

const part = (rating: number): string => (rating === 0 ? 'none' : `${rating}%`);

/** What a class turns away: `turns 90% of strike, none of magic`, `turns 50% of both`, `turns nothing`. */
export function turnsLine(c: CellClass): string {
  const { strike, magic } = TUNING.classes[c];
  if (strike === magic) return strike === 0 ? 'turns nothing' : `turns ${strike}% of both`;
  return `turns ${part(strike)} of strike, ${part(magic)} of magic`;
}

/** A shell cell's class and what it turns: `Stone · turns 90% of strike, none of magic`. Null on a shell before magic is met, whose ground is all Plain. */
export const classLine = (shell: Shell, key: string): string | null => (hasMagic(shell) ? `${capitalise(classOf(shell, key))} · ${turnsLine(classOf(shell, key))}` : null);
