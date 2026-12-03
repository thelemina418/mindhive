/**
 * The Philosopher's Stone (spec 08, #52): in Rubedo, Spirit that reaches the
 * Heart fills it instead of making honey, through four stages in turn. Its
 * progress (`stone`) and the Stones made (`stonesMade`) are kept by every
 * swarm. Pure.
 */
import { add, div, gte, mul, ONE, pow, sub, toNumber, ZERO, type Num } from './num';
import { TUNING } from './tuning';
import { triangle } from './multiplicatio';
import { hiveRates, type HiveRates, type Producing } from './routing';
import { fillsStone, type ArcFacts } from './arc';
import { jellyPaid, type GameState } from './state';
import { stoneMade } from './progress';

/** The Stone's four stages, filled in turn. */
export const STAGES = ['Black', 'White', 'Yellow', 'Red'] as const;
export type Stage = (typeof STAGES)[number];

/**
 * How much more Stone `k` (0 for the first) needs than the first: `growth^k`
 * × the multiplier its Spirit is made at, `multiplier^(k(k+1)/2)`. Its
 * requirement outgrows its multiplier, so each Stone takes `growth` times the
 * hours of the last on the same hive.
 */
const stoneGrowth = (k: number): Num => (k > 0 ? mul(pow(TUNING.stone.growth, k), pow(TUNING.stone.multiplier, triangle(k))) : ONE);

/** The Spirit stage `index` of Stone `k` (0 for the first) needs: its `TUNING.stone.stages` size, grown by Multiplicatio. */
export const stageSize = (k: number, index: number): Num => mul(TUNING.stone.stages[index]!, stoneGrowth(k));

/** The Spirit Stone `k` (0 for the first) needs in all: its four stages' sizes. */
export const stoneTotal = (k: number): Num => STAGES.reduce((total, _s, i) => add(total, stageSize(k, i)), ZERO);

/** The state facts the Stone is read from. */
export type StoneFacts = Pick<GameState, 'stone' | 'stonesMade'>;

/**
 * The Spirit the current Stone may hold now (#63): the first Stone's stages
 * whose royal jelly (`TUNING.stone.jelly`) the swarms have paid in all,
 * summed, the earlier ones first; a stage waiting for its jelly holds back
 * every stage after it. Once all four are open, or once a Stone has been
 * made, the whole Stone (`stoneTotal`).
 */
export function stoneOpen(state: StoneFacts & Pick<GameState, 'history'>): Num {
  const k = state.stonesMade;
  if (k > 0) return stoneTotal(k);
  const paid = jellyPaid(state);
  let open = ZERO;
  for (let i = 0; i < STAGES.length; i++) {
    if (!gte(paid, TUNING.stone.jelly[i]!)) return open;
    open = add(open, stageSize(k, i));
  }
  return open;
}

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

/** The stages of the Stone filled from `before` to `after` (`stoneProgress`): what a session, breather or report records as `stone`. */
export const stoneFilled = (before: StoneFacts, after: StoneFacts): number => stoneProgress(after) - stoneProgress(before);

/**
 * The Stones made count, when a session or breather that filled `stages` of
 * the Stone (its report's `stone`) and ended in `state` completed one; null
 * when it completed none. Read from the whole Stones in `stoneProgress`, so
 * nothing new is kept.
 */
export function stoneMadeBy(state: StoneFacts, stages: number): number | null {
  // The slack keeps a session begun exactly at a Stone's start from reading as one made.
  const before = Math.floor(Math.max(0, stoneProgress(state) - stages) / STAGES.length + 1e-9);
  return before < state.stonesMade ? state.stonesMade : null;
}

/**
 * `state` with `spirit` more gathered towards the Stone. Each Stone it
 * completes raises `stonesMade`, its excess carried into the next, so a long
 * advance across several Stones counts each one. While a stage of the first
 * Stone waits for its royal jelly (`stoneOpen`), the Stone holds full at the
 * stages before it and the Spirit beyond gathers nothing.
 */
export function fillStone<S extends StoneFacts & Pick<GameState, 'history'>>(state: S, spirit: Num): S {
  if (!spirit.gt(0)) return state;
  let stone = add(state.stone, spirit);
  const open = stoneOpen(state);
  if (!stoneMade(state) && !gte(open, stoneTotal(0))) {
    // A stage waits for its jelly: fill up to it, and take nothing back from a Stone already past it.
    if (gte(state.stone, open)) return state;
    return { ...state, stone: gte(stone, open) ? open : stone };
  }
  let made = state.stonesMade;
  for (let total = stoneTotal(made); gte(stone, total); total = stoneTotal(made)) {
    stone = sub(stone, total);
    made += 1;
  }
  return { ...state, stone, stonesMade: made };
}

/**
 * The Spirit qi/s a hive's `rates` put into the Stone: the Spirit arriving at
 * the Heart, +25% × strength with Aleph, once on the whole (ADR 0004). Spirit
 * already makes no honey where it fills the Stone, so Aleph makes none.
 */
export const intoTheStone = (rates: Pick<HiveRates, 'spirit' | 'paths'>): Num =>
  mul(rates.spirit, 1 + TUNING.paths.Aleph * (rates.paths.find((p) => p.path === 'Aleph')?.strength ?? 0));

/** The Spirit qi/s that fills the Stone in `mode` at speed ×1: `intoTheStone`, in an arc whose rules fill it, otherwise none. */
export function stoneRate(state: Parameters<typeof hiveRates>[0] & ArcFacts, mode: Producing = 'focus'): Num {
  return fillsStone(state) ? intoTheStone(hiveRates(state, mode)) : ZERO;
}
