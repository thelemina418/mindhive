/**
 * The vows (spec 06, Vows; Between shells): hardships the next attempt is
 * bound to for a larger bounty, taken and set aside on the Tree in any
 * tending once two shells have fallen, bound at the swarm until the next,
 * and kept for the attempts after until set aside. Each is seen on the map:
 * Adamant's ground recovers faster (fewer notches), Unwalled's cells just taken start with no walls,
 * Ascesis starts and hatches a smaller brood. What each does is read here, so
 * `play`, the swarm and the readouts share one rule. Pure.
 */
import { TUNING } from './tuning';
import { VOWS, type GameState, type VowId } from './state';

/** Whether `vow` is one of the vows. */
export const isVowId = (vow: unknown): vow is VowId => (VOWS as readonly unknown[]).includes(vow);

/** Whether the Tree shows the vows: at least two shells defeated, counted once each. */
export const showsVows = (state: GameState): boolean => new Set(state.ladder.defeats.map((d) => d.shell)).size >= 2;

/** Whether `vow` may be taken for the next attempt now: the vows shown, and not taken yet. `permits` waits for tending. */
export const mayTakeVow = (state: GameState, vow: VowId): boolean => isVowId(vow) && showsVows(state) && !state.nextVows.includes(vow);

/** Whether `vow` may be set aside from the next attempt now: taken for it. The attempt now stays bound to its own until the swarm. */
export const maySetAsideVow = (state: GameState, vow: VowId): boolean => state.nextVows.includes(vow);

/** `state` with `vow` taken for the next attempt, in the panel's order. */
export function takeVow(state: GameState, vow: VowId): GameState {
  if (!mayTakeVow(state, vow)) return state;
  return { ...state, nextVows: VOWS.filter((v) => v === vow || state.nextVows.includes(v)) };
}

/** `state` with `vow` set aside from the next attempt. */
export function setAsideVow(state: GameState, vow: VowId): GameState {
  if (!maySetAsideVow(state, vow)) return state;
  return { ...state, nextVows: state.nextVows.filter((v) => v !== vow) };
}

/** What `vows` multiply the bounty by: `vows.bounty` each. */
export const vowBounty = (vows: readonly VowId[]): number => TUNING.vows.bounty ** vows.length;

/** What `vows` multiply the shell's recovery by: Adamant's `vows.recovery`, else 1. */
export const vowRecovery = (vows: readonly VowId[]): number => (vows.includes('adamant') ? TUNING.vows.recovery : 1);

/** Whether a cell the hive has just taken starts with no walls: under Unwalled (spec 06, Vows; ADR 0023). */
export const unwalled = (vows: readonly VowId[]): boolean => vows.includes('unwalled');

/** What `vows` multiply the brood by, at the start and in the hatching: Ascesis's `vows.brood`, else 1. */
export const vowBrood = (vows: readonly VowId[]): number => (vows.includes('ascesis') ? TUNING.vows.brood : 1);

/** One vow as the Tree's panel reads it: its name, what it does, whether it is taken for the next attempt, whether the attempt now is bound to it, and what it multiplies the bounty by. */
export interface VowReadout {
  readonly vow: VowId;
  readonly name: string;
  readonly effect: string;
  readonly taken: boolean;
  readonly bound: boolean;
  readonly bountyFactor: number;
}

const NAMES: Readonly<Record<VowId, string>> = { adamant: 'Adamant', unwalled: 'Unwalled', ascesis: 'Ascesis' };

const EFFECTS: Readonly<Record<VowId, () => string>> = {
  adamant: () => `shell recovery ×${TUNING.vows.recovery}`,
  unwalled: () => 'no walls on a cell just taken',
  ascesis: () => `brood ×${TUNING.vows.brood}`,
};

/** Every vow, in `VOWS`' order, as the Tree shows it (spec 06, Pure readouts). */
export const vowReadout = (state: GameState): readonly VowReadout[] =>
  VOWS.map((vow) => ({ vow, name: NAMES[vow], effect: EFFECTS[vow](), taken: state.nextVows.includes(vow), bound: state.vows.includes(vow), bountyFactor: TUNING.vows.bounty }));
