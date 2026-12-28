/**
 * The Queen powers as the Tree reads them (spec 09, What lasts): each named
 * for its building (`Nursery · hatching ×3`), with what the next level makes
 * of the lever, what that is on the hive now, and its price. Read through the
 * rules `play` steps, so `after` is what the next second makes. Pure.
 */
import { hatchingNow } from './hive';
import { MAKES, type Per } from './lever-readout';
import { planetOf, queenGives } from './levers';
import { gte } from './num';
import type { Planet } from './planets';
import { offered, powerPrice, withPower } from './queen';
import type { BuildingKind, GameState } from './state';
import { boundQueen } from './vows';

/** One power as the Tree reads it. */
export interface PowerReadout {
  readonly planet: Planet;
  readonly kind: BuildingKind;
  /** What its lever does: `hatching`, `strike`. */
  readonly word: string;
  readonly level: number;
  /** What the levels held multiply the lever by, and what one more would. */
  readonly gives: number;
  readonly next: number;
  /** What the hive's lever makes now and with the next level, a `unit`; both 0 where no bee of it is at work. */
  readonly unit: Per;
  readonly before: number;
  readonly after: number;
  /** Whether its building has been raised in this hive: with none, the power waits for it. */
  readonly raised: boolean;
  readonly price: number;
  readonly affordable: boolean;
}

/** What `kind`'s lever makes in all: as its building's row reads it, but the whole of the hatching, the hive's own and the nurses'. */
const makes = (state: GameState, kind: BuildingKind): number => (kind === 'nursery' ? 3600 * hatchingNow(state) : MAKES[kind].measure(state));

/** Every power on offer (`offered`), in the panel's order of buildings. */
export const queenReadout = (state: GameState): readonly PowerReadout[] =>
  offered(state).map((kind): PowerReadout => {
    const planet = planetOf(kind);
    const queen = withPower(state.queen, planet);
    const price = powerPrice(state.queen, planet);
    return {
      planet,
      kind,
      word: MAKES[kind].word,
      level: state.queen[planet],
      gives: queenGives(state.queen, planet),
      next: queenGives(queen, planet),
      unit: MAKES[kind].unit,
      before: makes(state, kind),
      after: makes({ ...state, queen }, kind),
      // The hive hatches with no Nursery, and works with no Heart raised.
      raised: kind === 'heart' || kind === 'nursery' || state.buildings[kind].level > 0,
      price,
      affordable: gte(state.jelly, price),
    };
  });

/** The powers held, as the Inspector's line on the Heart reads them, under the vows this hive is bound to: `honey ×3 · hatching ×9`; null with none. */
export function powersHeld(state: GameState): string | null {
  const held = offered(state).filter((k) => state.queen[planetOf(k)] > 0);
  const queen = boundQueen(state.queen, state.vows);
  const times = (x: number): number => (x < 10 ? Math.round(x * 10) / 10 : Math.round(x));
  return held.length === 0 ? null : held.map((k) => `${MAKES[k].word} ×${times(queenGives(queen, planetOf(k)))}`).join(' · ');
}
