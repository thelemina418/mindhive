/** Small wordings the panel and the Inspector share. Pure. */
import { TUNING, type TrainedCaste } from '../engine/engine';

/** `word` with its first letter capitalised: `Armoury`. */
export const capitalise = (word: string): string => word[0]!.toUpperCase() + word.slice(1);

/** A building's level (spec 09, The panel): the levels raised, and the free ones its planet gives, half again in a session given to that planet: `12 + 3`, `12 + 4.5`, `12`. */
export const levelWords = ({ level, free, own }: { level: number; free: number; own: boolean }): string => (free === 0 ? String(level) : `${level} + ${own ? free * TUNING.levers.own : free}`);

/** One bee of each trained caste. */
export const ONE: Readonly<Record<TrainedCaste, string>> = { nurses: 'nurse', builders: 'builder', soldiers: 'soldier', chandlers: 'chandler', melissae: 'melissa', scouts: 'scout' };

/** A small count in a word: `eight`. */
export const word = (n: number): string => ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'][n] ?? String(n);
