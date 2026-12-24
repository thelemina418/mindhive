/**
 * The tally (spec 03, Made exact: the return report, #348): what the tended
 * hive did by itself, counted as `play` steps it, for the return report to
 * read as the change since its start. Every count only rises over an
 * attempt; a swarm starts the next from nothing. Imports no engine logic.
 */
import { ZERO, type Num } from './num';
import type { ByKind } from './hive-state';

/**
 * The counts: the honey the workers `made`; the whole bees `hatched`, and of
 * them those who joined the nurses and the builders; the cell `levels` the
 * builders finished; the building levels finished by kind (`builtUp`) and the
 * honey their stints took; the seconds the build-up order's first building
 * `waited` for honey; the wax laid; the scaffolds raised and their honey; the
 * walls her husks emptied; her husks that came and those that died on the
 * wax; the cells her husks took back, each with how many times (`lostTo`);
 * and the reliquaries taken, the royal
 * jelly their first takes paid and the honey their caches paid, and the
 * royal jelly a first completion paid (spec 06, Between shells).
 */
export interface Tally {
  readonly made: Num;
  readonly hatched: number;
  readonly nursesHatched: number;
  readonly buildersHatched: number;
  readonly levels: number;
  readonly builtUp: ByKind;
  readonly builtUpHoney: Num;
  readonly waited: number;
  readonly waxLaid: number;
  readonly scaffolds: number;
  readonly scaffoldHoney: Num;
  readonly wallsEmptied: number;
  readonly husksCame: number;
  readonly husksDied: number;
  readonly lostTo: Readonly<Record<string, number>>;
  readonly reliquaries: number;
  readonly reliquaryJelly: number;
  readonly reliquaryHoney: Num;
  readonly completionJelly: number;
}

/** Nothing counted: a new attempt's tally. */
export const NO_TALLY: Tally = {
  made: ZERO,
  hatched: 0,
  nursesHatched: 0,
  buildersHatched: 0,
  levels: 0,
  builtUp: { nursery: 0, lodge: 0, armoury: 0, chandlery: 0 },
  builtUpHoney: ZERO,
  waited: 0,
  waxLaid: 0,
  scaffolds: 0,
  scaffoldHoney: ZERO,
  wallsEmptied: 0,
  husksCame: 0,
  husksDied: 0,
  lostTo: {},
  reliquaries: 0,
  reliquaryJelly: 0,
  reliquaryHoney: ZERO,
  completionJelly: 0,
};

/** A tally `play` counts into over its steps, and freezes back. */
export type Counting = { -readonly [K in keyof Tally]: Tally[K] };

/** `t` to count into. */
export const counting = (t: Tally): Counting => ({ ...t });
