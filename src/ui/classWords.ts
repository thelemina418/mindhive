/**
 * The shell's classes of ground in words (spec 09, The two arms; GLOSSARY.md, Class,
 * Rating): what the Inspector's card, a cell's accessible name and the
 * Grimoire's page say, from the one table the rules read. Pure.
 */
import { classOf, hasMagic, TUNING, type CellClass, type Ratings, type Shell } from '../engine/engine';
import { capitalise } from './words';

const turned = ({ strike, magic }: Ratings): string => {
  if (strike === magic) return strike === 0 ? 'turns nothing' : `turns ${strike}% of both`;
  return `turns ${part(strike)} of strike, ${part(magic)} of magic`;
};

const part = (rating: number): string => (rating === 0 ? 'none' : `${rating}%`);

/** What a class turns away: `turns 90% of strike, none of magic`, `turns 50% of both`, `turns nothing`; under a Breach, `less` of it (`Acting.breached`), and of what strike it turns the share that `counts` (`strikeCounts`). */
export function turnsLine(c: CellClass, less = 0, counts = 1): string {
  const { strike, magic } = TUNING.classes[c];
  const left = (rating: number): number => Math.round(rating * (1 - less));
  return turned({ strike: left(strike * counts), magic: left(magic) });
}

/** A shell cell's class and what it turns: `Stone · turns 90% of strike, none of magic`, or, under a Breach that leaves it `less` to turn (`Acting.breached`), `Stone, breached · turns nothing`. Null on a shell before magic is met, whose ground is all Plain. */
export function classLine(shell: Shell, key: string, less = 0, counts = 1): string | null {
  if (!hasMagic(shell)) return null;
  const at = classOf(shell, key);
  return `${capitalise(at)}${less > 0 && at !== 'plain' ? ', breached' : ''} · ${turnsLine(at, less, counts)}`;
}
