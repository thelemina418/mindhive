/**
 * The vows (spec 06, Vows): hardships the next attempt is bound to for a
 * larger bounty, taken and set aside in the bivouac once two shells have
 * fallen, and bound from leaving it until the swarm. Each is seen on the map:
 * Adamant's ground recovers faster (fewer notches), Unwalled places and raises no fort,
 * Ascesis starts and hatches a smaller brood. What each does is read here, so
 * `play`, leaving the bivouac and the readouts share one rule. Pure.
 */
import { TUNING } from './tuning';
import { inBivouac, VOWS, type BuildingKind, type GameState, type VowId } from './state';

/** Whether `vow` is one of the vows. */
export const isVowId = (vow: unknown): vow is VowId => (VOWS as readonly unknown[]).includes(vow);

/** Whether the bivouac shows the vows: at least two shells defeated, counted once each. */
export const showsVows = (state: GameState): boolean => new Set(state.ladder.defeats.map((d) => d.shell)).size >= 2;

/** The vows the attempt now is bound to, or in the bivouac those taken for the next. */
export const vowsNow = (state: GameState): readonly VowId[] => state.bivouac?.vows ?? state.vows;

/** Whether `vow` may be taken now: in the bivouac, the vows shown, and not taken yet. */
export const mayTakeVow = (state: GameState, vow: VowId): boolean => inBivouac(state) && showsVows(state) && !state.bivouac.vows.includes(vow);

/** Whether `vow` may be set aside now: in the bivouac, and taken. Once the bivouac is left it is bound until the swarm. */
export const maySetAsideVow = (state: GameState, vow: VowId): boolean => inBivouac(state) && state.bivouac.vows.includes(vow);

/** `state` with `vow` taken for the next attempt, in the panel's order. */
export function takeVow(state: GameState, vow: VowId): GameState {
  if (!mayTakeVow(state, vow)) return state;
  const vows = VOWS.filter((v) => v === vow || state.bivouac!.vows.includes(v));
  return { ...state, bivouac: { ...state.bivouac!, vows } };
}

/** `state` with `vow` set aside. */
export function setAsideVow(state: GameState, vow: VowId): GameState {
  if (!maySetAsideVow(state, vow)) return state;
  return { ...state, bivouac: { ...state.bivouac!, vows: state.bivouac!.vows.filter((v) => v !== vow) } };
}

/** What `vows` multiply the bounty by: `vows.bounty` each. */
export const vowBounty = (vows: readonly VowId[]): number => TUNING.vows.bounty ** vows.length;

/** What `vows` multiply the shell's recovery by: Adamant's `vows.recovery`, else 1. */
export const vowRecovery = (vows: readonly VowId[]): number => (vows.includes('adamant') ? TUNING.vows.recovery : 1);

/** What `vows` multiply the brood by, at the start and in the hatching: Ascesis's `vows.brood`, else 1. */
export const vowBrood = (vows: readonly VowId[]): number => (vows.includes('ascesis') ? TUNING.vows.brood : 1);

/** Whether `vows` forbid `kind` to be placed or raised: Unwalled forbids forts. */
export const forbids = (vows: readonly VowId[], kind: BuildingKind): boolean => kind === 'fort' && vows.includes('unwalled');

/** One vow as the bivouac's panel reads it: its name, what it does, whether it is taken, and what it multiplies the bounty by. */
export interface VowReadout {
  readonly vow: VowId;
  readonly name: string;
  readonly effect: string;
  readonly taken: boolean;
  readonly bountyFactor: number;
}

const NAMES: Readonly<Record<VowId, string>> = { adamant: 'Adamant', unwalled: 'Unwalled', ascesis: 'Ascesis' };

const EFFECTS: Readonly<Record<VowId, () => string>> = {
  adamant: () => `shell recovery ×${TUNING.vows.recovery}`,
  unwalled: () => 'no fort placed or raised',
  ascesis: () => `brood ×${TUNING.vows.brood}`,
};

/** Every vow, in `VOWS`' order, as the bivouac shows it (spec 06, Pure readouts). */
export const vowReadout = (state: GameState): readonly VowReadout[] =>
  VOWS.map((vow) => ({ vow, name: NAMES[vow], effect: EFFECTS[vow](), taken: vowsNow(state).includes(vow), bountyFactor: TUNING.vows.bounty }));
