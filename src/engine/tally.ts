/**
 * The tally (spec 03, Made exact: the return report, #348): what the tended
 * hive did by itself, counted as `play` steps it, for the return report to
 * read as the change since its start. Every count only rises over an
 * attempt; a swarm starts the next from nothing. Imports no engine logic.
 */
import { ZERO, type Num } from './num';
import type { ResearchId } from './research-state';
import { NO_CASTES, type ByCaste } from './hive-state';

/**
 * The counts: the honey the workers `made`, and the `pollen` scouts brought and cells taken gave; the whole bees `hatched`, and the
 * workers `trained` into each caste; the cell `levels` the builders
 * finished, and the Works they built; the wax laid and the honey it cost; the shell's surges sent; the husks
 * that struck and those of them that died on the wax; the cells the shell's husks took back, each with how many times (`lostTo`);
 * and the reliquaries taken, the royal
 * jelly their first takes paid and the honey their caches paid, and the
 * royal jelly a first completion paid (spec 06, Between shells).
 */
export interface Tally {
  readonly made: Num;
  readonly pollen: Num;
  /** What the scouts finished studying, first first (#716). */
  readonly researched: readonly ResearchId[];
  readonly hatched: number;
  readonly trained: ByCaste;
  readonly levels: number;
  readonly works: number;
  readonly waxLaid: number;
  readonly waxHoney: Num;
  readonly surges: number;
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
  pollen: ZERO,
  researched: [],
  hatched: 0,
  trained: NO_CASTES,
  levels: 0,
  works: 0,
  waxLaid: 0,
  waxHoney: ZERO,
  surges: 0,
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
