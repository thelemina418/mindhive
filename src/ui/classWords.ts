/**
 * The shell's classes of ground in words (spec 09, The two arms; GLOSSARY.md, Class,
 * Rating): what the Inspector's card, a cell's accessible name and the
 * Grimoire's page say, from the one table the rules read. Pure.
 */
import { classOf, hasMagic, TUNING, type CellClass, type Ratings, type Shell } from '../engine/engine';
import { capitalise } from './words';

const blocked = ({ strike, magic }: Ratings): string => {
  if (strike === magic) return strike === 0 ? 'blocks nothing' : `blocks ${strike}% of both`;
  return `blocks ${part(strike)} of strike, ${part(magic)} of magic`;
};

const part = (rating: number): string => (rating === 0 ? 'none' : `${rating}%`);

/** What a class blocks: `blocks 90% of strike, none of magic`, `blocks 50% of both`, `blocks nothing`; under a Breach, `less` of it (`Acting.breached`), and of what strike it blocks the share that `counts` (`strikeCounts`). */
export function blocksLine(c: CellClass, less = 0, counts = 1): string {
  const { strike, magic } = TUNING.classes[c];
  const left = (rating: number): number => Math.round(rating * (1 - less));
  return blocked({ strike: left(strike * counts), magic: left(magic) });
}

/** A shell cell's class and what it blocks: `Stone · blocks 90% of strike, none of magic`, or, under a Breach that leaves it `less` to block (`Acting.breached`), `Stone, breached · blocks nothing`. Null on a shell before magic is met, whose ground is all Plain. */
export function classLine(shell: Shell, key: string, less = 0, counts = 1): string | null {
  if (!hasMagic(shell)) return null;
  const at = classOf(shell, key);
  return `${capitalise(at)}${less > 0 && at !== 'plain' ? ', breached' : ''} · ${blocksLine(at, less, counts)}`;
}
