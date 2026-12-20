/**
 * What the blessings (spec 07, as revised by #425) do to the rules
 * underneath them, read once from the state for `play` and every readout
 * alike, so readouts equal play: how far the warmth carries, the cells a
 * step of her alarm needs, and her husks' pace. Pure.
 */
import { alarmStep, huskPace, warmthKept, type Blessed } from './blessings';
import { NO_GLOW, type Glow } from './warmth';
import type { GameState } from './state';

/** What the state the sway is read from holds. */
export type Swayed = Blessed & Pick<GameState, 'session'>;

/** The warmth's glow now: its loss ÷ ☉'s factor. */
export const glowOf = (state: Swayed): Glow => ({ kept: warmthKept(state), at: NO_GLOW.at });

/** What the blessings do to the rules underneath them now. */
export interface Sway {
  readonly glow: Glow;
  /** The cells a step of her alarm needs. */
  readonly alarmStep: number;
  /** Her husks' clock against the hive's played seconds. */
  readonly huskPace: number;
}

/** The sway now. */
export const swayOf = (state: Swayed): Sway => ({ glow: glowOf(state), alarmStep: alarmStep(state), huskPace: huskPace(state) });
