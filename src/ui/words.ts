/** Small wordings the panel and the Inspector share. Pure. */
import { TUNING } from '../engine/engine';

/** `word` with its first letter capitalised: `Armoury`. */
export const capitalise = (word: string): string => word[0]!.toUpperCase() + word.slice(1);

/** A place in an order as written: `1st`, `2nd`, `3rd`, `4th`. */
export const turn = (n: number): string => `${n}${n % 100 >= 11 && n % 100 <= 13 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th')}`;

/** A building's level (spec 09, The panel): the levels raised, and the free ones its planet gives, half again in a session of that planet's own habit: `12 + 3`, `12 + 4.5`, `12`. */
export const levelWords = ({ level, free, own }: { level: number; free: number; own: boolean }): string => (free === 0 ? String(level) : `${level} + ${own ? free * TUNING.levers.own : free}`);
