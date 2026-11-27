/**
 * The Philosopher's Stone (spec 08, #52): in Rubedo, Spirit that reaches the
 * Heart fills it instead of making honey, through four stages in turn. Its
 * progress (`stone`) and the Stones made (`stonesMade`) are kept by every
 * swarm. Pure.
 */
import { add, D, div, gte, sub, toNumber, ZERO, type Num } from './num';
import { TUNING } from './tuning';
import { hiveRates, type Producing } from './routing';
import { arcOf, arcRules, type ArcFacts } from './arc';
import type { GameState } from './state';

/** The Stone's four stages, filled in turn. */
export const STAGES = ['Black', 'White', 'Yellow', 'Red'] as const;
export type Stage = (typeof STAGES)[number];

/**
 * The Spirit stage `index` of Stone `k` (0 for the first) needs: its
 * `TUNING.stone.stages` size. Every Stone has the first Stone's sizes until
 * Multiplicatio (#54) grows them.
 */
export const stageSize = (_k: number, index: number): Num => D(TUNING.stone.stages[index]!);

/** The Spirit Stone `k` (0 for the first) needs in all: its four stages' sizes. */
export const stoneTotal = (k: number): Num => STAGES.reduce((total, _s, i) => add(total, stageSize(k, i)), ZERO);

/** The state facts the Stone is read from. */
export type StoneFacts = Pick<GameState, 'stone' | 'stonesMade'>;

/** Where the current Stone stands: its stage, that stage's index and the share of it filled (0 to below 1). */
export interface StoneStage {
  readonly stage: Stage;
  readonly index: number;
  readonly share: number;
}

/** The current Stone's stage and the share of that stage filled. */
export function stoneStage(state: StoneFacts): StoneStage {
  let left = state.stone;
  for (let index = 0; index < STAGES.length; index++) {
    const size = stageSize(state.stonesMade, index);
    if (!gte(left, size)) return { stage: STAGES[index]!, index, share: Math.max(0, Math.min(1, toNumber(div(left, size)))) };
    left = sub(left, size);
  }
  // Only a Stone not yet carried over reads full: `fillStone` never leaves one so.
  return { stage: 'Red', index: STAGES.length - 1, share: 1 };
}

/** How many stages have been filled in all, the current one's share included: 4 per Stone made. What the summary's `Stone +N%` is a share of. */
export function stoneProgress(state: StoneFacts): number {
  const { index, share } = stoneStage(state);
  return state.stonesMade * STAGES.length + index + share;
}

/**
 * `state` with `spirit` more gathered towards the Stone. Each Stone it
 * completes raises `stonesMade`, its excess carried into the next, so a long
 * advance across several Stones counts each one.
 */
export function fillStone<S extends StoneFacts>(state: S, spirit: Num): S {
  if (!spirit.gt(0)) return state;
  let stone = add(state.stone, spirit);
  let made = state.stonesMade;
  for (let total = stoneTotal(made); gte(stone, total); total = stoneTotal(made)) {
    stone = sub(stone, total);
    made += 1;
  }
  return { ...state, stone, stonesMade: made };
}

/** The Spirit qi/s that fills the Stone in `mode` at speed ×1: the Spirit arriving at the Heart in an arc whose rules fill it, otherwise none. */
export function stoneRate(state: Parameters<typeof hiveRates>[0] & ArcFacts, mode: Producing = 'flow'): Num {
  return arcRules(arcOf(state)).fillsStone ? hiveRates(state, mode).spirit : ZERO;
}
