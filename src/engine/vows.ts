/**
 * Vows (spec 17, #194; GLOSSARY: Vow, Fulfilled): hardships the hive is bound
 * by from the bivouac, each multiplying the royal jelly a swarm pays, and
 * each fulfilled once for good, the first time a hive bound by it conquers
 * every cell it maps. The framework: the registry of vow definitions, taking
 * and setting aside, the jelly multiplier, fulfilment, and the hooks through
 * which a vow's hardship and its reward act. Each vow lives in its own module
 * (`vow-<name>.ts`), giving its definition; only `VOWS` here lists it. Pure.
 */
import type { CellKey, Hex, Hive } from './hive';
import { hexOf } from './hive';
import { isMapped } from './arc';
import { TUNING } from './tuning';
import type { GameState, VowId, Vows } from './state';
import { REGROWTH } from './vow-regrowth';
import { HARDENING } from './vow-hardening';
import { WARDS } from './vow-wards';
import { WEIGHT } from './vow-weight';

/**
 * What a vow's hardship, or its fulfilled reward, does: hooks the engine calls
 * at fixed points, each optional. A hook is pure and returns its input
 * unchanged (the very same object) when it does nothing.
 */
export interface VowHooks {
  /**
   * The hive founding deploys (and the bivouac draws), after the Queen row
   * furnished it: Weight multiplies its resistances here.
   */
  readonly founded?: (hive: Hive, state: GameState) => Hive;
  /**
   * The state just after `cell` was conquered, before the hive targets afresh:
   * Hardening hardens the qliphoth bordering it here.
   */
  readonly conquered?: (state: GameState, cell: CellKey) => GameState;
  /**
   * Whether the hardship acts on the qliphah at `cell`, for the Inspector's
   * vow line (spec 17); every qliphah when absent. Wards acts on the warded only.
   */
  readonly actsOn?: (state: GameState, cell: Hex) => boolean;
}

/** One vow: its id (and name), its words, and its hooks. Its jelly multiplier is `TUNING.vows[id].jelly`. */
export interface VowDef {
  readonly id: VowId;
  /** The bivouac's line for the hardship, a short phrase. */
  readonly hardship: string;
  /** The bivouac's line for the fulfilled reward, a short phrase. */
  readonly reward: string;
  /** What the hardship does while the hive is bound by the vow. */
  readonly effect: VowHooks;
  /** What the reward does in every hive founded after the vow is fulfilled. */
  readonly fulfilled: VowHooks;
}

/** The vows, in the bivouac's order. */
export const VOWS: readonly VowDef[] = [REGROWTH, HARDENING, WARDS, WEIGHT];

/** Whether `x` names a vow. */
export const isVow = (x: unknown): x is VowId => VOWS.some((v) => v.id === x);

/** The definition of vow `id`. */
export const vowDef = (id: VowId): VowDef => VOWS.find((v) => v.id === id)!;

/** The royal jelly multiplier of the vows taken: each vow's `TUNING.vows[id].jelly`, multiplied; ×1 with none. */
export const vowJelly = (vows: Pick<Vows, 'taken'>): number => vows.taken.reduce((m, id) => m * TUNING.vows[id].jelly, 1);

/**
 * The hooks acting in this hive, in `VOWS` order: each taken vow's hardship,
 * then each rewarding vow's reward.
 */
export function vowHooks(vows: Vows): readonly VowHooks[] {
  return [...VOWS.filter((v) => vows.taken.includes(v.id)).map((v) => v.effect), ...VOWS.filter((v) => vows.rewards.includes(v.id)).map((v) => v.fulfilled)];
}

/** `hive` passed through every acting vow's `founded` hook. */
export const vowsFound = (hive: Hive, state: GameState): Hive => vowHooks(state.vows).reduce((h, hooks) => hooks.founded?.(h, state) ?? h, hive);

/** `state` passed through every acting vow's `conquered` hook, after `cell` fell. */
export const vowsConquered = (state: GameState, cell: CellKey): GameState =>
  vowHooks(state.vows).reduce((s, hooks) => hooks.conquered?.(s, cell) ?? s, state);

/** The vows taken whose hardship acts on the qliphah at `cell`, in `VOWS` order: the Inspector's vow line. */
export const vowsOn = (state: GameState, cell: Hex): readonly VowId[] =>
  VOWS.filter((v) => state.vows.taken.includes(v.id) && (v.effect.actsOn?.(state, cell) ?? true)).map((v) => v.id);

/** Whether `vow` may be taken (`taken`) or set aside now: in the bivouac, taken only if not already, set aside only if taken. */
export const vowSettable = (state: Pick<GameState, 'bivouac' | 'vows'>, vow: VowId, taken: boolean): boolean =>
  state.bivouac && isVow(vow) && state.vows.taken.includes(vow) !== taken;

/** Takes `vow` or sets it aside (`vowSettable`); refused, the very same state. */
export function setVow(state: GameState, vow: VowId, taken: boolean): GameState {
  if (!vowSettable(state, vow, taken)) return state;
  const list = taken ? [...state.vows.taken, vow] : state.vows.taken.filter((v) => v !== vow);
  return { ...state, vows: { ...state.vows, taken: list } };
}

/**
 * Whether `hive` has conquered every cell it maps: no qliphah left on a
 * mapped cell (`isMapped`). What discloses vows, and fulfils those taken.
 */
export const everyCellConquered = (hive: Hive): boolean =>
  Object.entries(hive.cells).every(([k, c]) => c.kind !== 'sealed' || !isMapped(hive, hexOf(k)));

/**
 * Fulfils, for good, each vow taken that is not yet fulfilled, once the hive
 * (founded, not the bivouac's) has conquered every cell it maps. Its reward
 * acts from the next hive founded (`found` sets `rewards`). The very same
 * state when nothing is fulfilled.
 */
export function fulfil(state: GameState): GameState {
  const fresh = state.vows.taken.filter((v) => !state.vows.fulfilled.includes(v));
  if (fresh.length === 0 || state.bivouac || !everyCellConquered(state.hive)) return state;
  return { ...state, vows: { ...state.vows, fulfilled: [...state.vows.fulfilled, ...fresh] } };
}
