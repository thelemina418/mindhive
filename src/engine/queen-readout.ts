/**
 * The Queen powers as the bivouac's panel reads them (spec 06, Pure
 * readouts): each power's level, what its next level does to the attempt the
 * bivouac will begin, and its price. Read through the rules leaving the
 * bivouac and `play` use (`queen.ts`, `hatchRate`), so `after` is what the
 * attempt then starts with. Pure.
 */
import { gte } from './num';
import { hatchRate } from './hive';
import { rateFactor } from './blessings';
import { fullyHeld, POWER_NAMES, powerPrice, startingBrood, startingHoney } from './queen';
import { TUNING } from './tuning';
import { vowBrood, vowsNow } from './vows';
import { NO_STRENGTH, QUEEN_POWERS, type GameState, type Queen, type QueenPower } from './state';

/**
 * One power as the panel reads it (`Fecund · 2 · starting brood ×1.5 · 900 →
 * 1350`): the level held, its effect, the measure it moves now and with the
 * next level (per `unit`), and the next level's price in jelly (null once
 * every level is held) and whether the jelly covers it.
 */
export interface PowerReadout {
  readonly power: QueenPower;
  readonly name: string;
  readonly level: number;
  readonly effect: string;
  readonly unit: '' | '/min';
  readonly before: number;
  readonly after: number;
  readonly price: number | null;
  readonly affordable: boolean;
}

/** What a power does, as the readout reads it: its effect, and the measure it moves on the attempt `state` will begin, with `queen`. */
interface Effect {
  readonly effect: (state: GameState) => string;
  readonly unit: '' | '/min';
  readonly measure: (state: GameState, queen: Queen) => number;
}

/** The cells a new attempt on the map laid out now holds: the Heart and its ring. */
const heldAtStart = (state: GameState): number => Object.values(state.map.cells).filter((c) => c.side === 'hive').length;

const EFFECTS: { readonly [P in QueenPower]: Effect } = {
  // The bees on the first frame, Ascesis's smaller brood included.
  fecund: { effect: () => `starting brood ×${TUNING.queen.fecund.factor}`, unit: '', measure: (s, queen) => startingBrood(queen) * vowBrood(vowsNow(s)) },
  // The honey on the first frame.
  viaticum: { effect: () => `+${TUNING.queen.viaticum.amount} honey to start`, unit: '', measure: (_s, queen) => startingHoney(queen) },
  // The hatching a minute on the first frame, before any strength or nurse, ♃'s blessing included: a second's is hundredths of a bee.
  quickening: { effect: () => `hatching ×${TUNING.queen.quickening.factor}`, unit: '/min', measure: (s, queen) => 60 * hatchRate(heldAtStart(s), 0, NO_STRENGTH, queen, vowsNow(s), rateFactor(s, 'Jupiter')) },
  // The buildings standing on the first frame: the plan's first kind, when it has one.
  temenos: {
    effect: (s) => `${s.buildPlan.kinds[0] ?? 'the build plan’s first kind'} on the Heart’s ring`,
    unit: '',
    measure: (s, queen) => (queen.temenos > 0 && s.buildPlan.kinds.length > 0 ? 1 : 0),
  },
};

/** `queen` with one more level of `power`, or as it is once every level is held. */
const raised = (queen: Queen, power: QueenPower): Queen => (fullyHeld(queen, power) ? queen : { ...queen, [power]: queen[power] + 1 });

/** Every number the bivouac's Queen powers show, in `QUEEN_POWERS`' order (spec 06, Pure readouts). */
export function queenReadout(state: GameState): readonly PowerReadout[] {
  const { queen } = state;
  return QUEEN_POWERS.map((power): PowerReadout => {
    const { effect, unit, measure } = EFFECTS[power];
    const price = fullyHeld(queen, power) ? null : powerPrice(queen, power);
    return {
      power,
      name: POWER_NAMES[power],
      level: queen[power],
      effect: effect(state),
      unit,
      before: measure(state, queen),
      after: measure(state, raised(queen, power)),
      price,
      affordable: price !== null && gte(state.jelly, price),
    };
  });
}
