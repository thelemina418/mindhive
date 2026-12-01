/**
 * The breather (03-cadence.md, Breather): taking the banked one, running it
 * (the hive ×2 and the Tide released) and its end, by itself or early. Pure.
 */
import { add, mul, sub, ZERO } from './num';
import { TUNING, type PathName } from './catalogue';
import { hiveRates } from './routing';
import { elementBonus } from './zodiac';
import { rectifiedLevels } from './rectified';
import { queenMultiplier } from './queen';
import { fillStone, stoneFilled, stoneRate } from './stone';
import { earn, session, type Breather, type BreatherEntry, type GameState } from './state';

/** A path's strength in the layout, 0 while inactive. */
const strengthOf = (state: GameState, path: PathName): number =>
  hiveRates(state).paths.find((p) => p.path === path)?.strength ?? 0;

/**
 * The length in seconds the banked breather would run if taken now: the
 * banked length × (1 + Resh base × Resh strength), or null with none banked.
 * What `Take breather · N min` shows and what `takeBreather` fixes.
 */
export function breatherLength(state: GameState): number | null {
  if (state.banked === null) return null;
  return state.banked * (1 + TUNING.paths.Resh * strengthOf(state, 'Resh'));
}

/**
 * Takes the banked breather at `at`: only in tending, with one banked and no
 * honesty owed. Its length is fixed now, and the whole Tide store is
 * scheduled to release over it. A report still shown is cleared.
 */
export function takeBreather(state: GameState, at: number): GameState {
  const length = breatherLength(state);
  if (state.session.mode !== 'tending' || length === null || state.honesty) return state;
  return {
    ...state,
    session: session('breather', at),
    breather: { length, elapsed: 0, tide: state.tide, released: ZERO, made: ZERO, stone: 0 },
    banked: null,
    report: null,
  };
}

/**
 * Skips the banked breather: it is forfeited, and tending goes on. Allowed
 * where taking it is (tending, one banked, no honesty owed).
 */
export function skipBreather(state: GameState): GameState {
  if (state.session.mode !== 'tending' || state.banked === null || state.honesty) return state;
  return { ...state, banked: null };
}

/**
 * Ends the running breather at `at`, paying only for the time it ran: the
 * unreleased Tide stays in the store. The result is the report and joins the
 * history. Outside a breather it changes nothing.
 */
export function endBreather(state: GameState, at: number): GameState {
  const b = state.breather;
  if (state.session.mode !== 'breather' || !b) return state;
  const result: BreatherEntry = { kind: 'breather', at, seconds: b.elapsed, honey: b.made, released: b.released };
  return {
    ...state,
    session: session('tending', at),
    breather: null,
    report: { ...result, stone: b.stone },
    history: [...state.history, result],
  };
}

/** The Spirit into the Stone over `seconds` of breather: its breather rate, run ×`TUNING.breather` (#52). */
export const breatherSpirit = (state: GameState, seconds: number) => mul(stoneRate(state, 'breather'), TUNING.breather * seconds);

/** The hive's honey over `seconds` of breather: its breather rates, run ×`TUNING.breather`. */
export const breatherHoney = (state: GameState, seconds: number) =>
  mul(hiveRates(state, 'breather').honey, TUNING.breather * seconds);

/**
 * Runs the breather for `seconds`: the hive at ×2 with no fixing, plus the
 * Tide released over them, which arrives at the Heart as Water qi and becomes
 * honey × the Samekh multiplier × the Water triplicity bonus × the Queen
 * honey multiplier, both of which act only at the Heart (ADR 0001). Release
 * stops once the whole scheduled Tide is out. Breather time is trusted and is
 * not credited.
 */
export function breathe(state: GameState, b: Breather, seconds: number): GameState {
  const hive = breatherHoney(state, seconds);
  const elapsed = b.elapsed + seconds;
  const released = mul(b.tide, Math.min(1, elapsed / b.length));
  const releasing = sub(released, b.released);
  const samekh = 1 + (TUNING.paths.Samekh - 1) * strengthOf(state, 'Samekh');
  const made = add(hive, mul(releasing, samekh * elementBonus(rectifiedLevels(state.hive, state.zodiac), 'Water') * queenMultiplier(state.queen)));
  // The hive at ×2 fills the Stone too; the released Tide arrives as Water, never Spirit.
  const filled = fillStone(earn(state, made), breatherSpirit(state, seconds));
  return {
    ...filled,
    tide: sub(state.tide, releasing),
    breather: { ...b, elapsed, released, made: add(b.made, made), stone: b.stone + stoneFilled(state, filled) },
  };
}
