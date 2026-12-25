/**
 * The Queen powers as the Tree's panel reads them (spec 06, Pure readouts):
 * each power's level, what its next level does, when it acts (at once, or
 * from the next attempt), and its price. Read through the rules the swarm
 * and `play` use (`queen.ts`, `hatchRate`), so `after` is what the next
 * attempt starts with, or Quickening's hatching now. Pure.
 */
import { gte } from './num';
import { hatchRate } from './hive';
import { achievementFactor } from './achievements';
import { fromNext, OFFERED, POWER_NAMES, powerPrice, startingBrood, startingHoney } from './queen';
import { TUNING } from './tuning';
import { vowBrood } from './vows';
import { shellOf, type ShellId } from './shells';
import { swarmsTo } from './swarm';
import { attemptHoney, type GameState, type Queen, type QueenPower } from './state';

/**
 * One power as the panel reads it (`Fecund · 2 · starting brood ×1.5 · 900 →
 * 1350 · from the next attempt`): the level held, its effect, the measure it
 * moves now and with the next level (per `unit`), when it acts (`when`, null
 * for at once), and the next level's price in jelly and whether the jelly covers it.
 */
export interface PowerReadout {
  readonly power: QueenPower;
  readonly name: string;
  readonly level: number;
  readonly effect: string;
  readonly when: 'from the next attempt' | null;
  readonly unit: '' | '/h';
  readonly before: number;
  readonly after: number;
  readonly price: number;
  readonly affordable: boolean;
}

/** What a power does, as the readout reads it: its effect, and the measure it moves on the attempt `state` will begin, with `queen`. */
interface Effect {
  readonly effect: (state: GameState) => string;
  readonly unit: '' | '/h';
  readonly measure: (state: GameState, queen: Queen) => number;
}

/** The shell the next attempt is on: the one the hive swarms to, or the one it is on with none marked. */
const next = (state: GameState): ShellId => swarmsTo(state) ?? shellOf(state).id;

const EFFECTS: Readonly<Record<QueenPower, Effect>> = {
  // The bees on the next attempt's first frame, Ascesis's smaller brood included if taken for it.
  fecund: { effect: () => `starting brood ×${TUNING.queen.fecund.factor}`, unit: '', measure: (s, queen) => startingBrood(queen, next(s)) * vowBrood(s.nextVows) },
  // The honey on the first frame: the attempt's own and Viaticum's.
  viaticum: { effect: () => `+${TUNING.queen.viaticum.amount} honey to start`, unit: '', measure: (s, queen) => attemptHoney(next(s)) + startingHoney(queen) },
  // The hatching an hour on the first frame, before any nurse, Transitus included: a second's is thousandths of a bee.
  quickening: { effect: () => `hatching ×${TUNING.queen.quickening.factor}`, unit: '/h', measure: (s, queen) => 3600 * hatchRate(0, queen, s.vows, achievementFactor(s, 'hatching')) },
};

/** `queen` with one more level of `power`. */
const raised = (queen: Queen, power: QueenPower): Queen => ({ ...queen, [power]: queen[power] + 1 });

/** Every number the Tree's Queen powers show, for the powers on offer in `OFFERED`'s order (spec 06, Pure readouts). */
export function queenReadout(state: GameState): readonly PowerReadout[] {
  const { queen } = state;
  return OFFERED.map((power): PowerReadout => {
    const { effect, unit, measure } = EFFECTS[power];
    const price = powerPrice(queen, power);
    return {
      power,
      name: POWER_NAMES[power],
      level: queen[power],
      effect: effect(state),
      when: fromNext(power) ? 'from the next attempt' : null,
      unit,
      before: measure(state, queen),
      after: measure(state, raised(queen, power)),
      price,
      affordable: gte(state.jelly, price),
    };
  });
}
