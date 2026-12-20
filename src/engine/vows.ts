/**
 * The vows (spec 06, Vows in levels; Between shells): hardships the next
 * attempt is bound to for a larger bounty, each at a level from I to III,
 * taken and set aside on the Tree in any tending once two shells have
 * fallen, bound at the swarm until the next, and kept for the attempts after
 * until set aside. A vow's level opens once the one below it has been
 * fulfilled, a shell defeated under it at that level or higher, on any
 * shell. Each is seen on the map: Adamant's ground recovers faster (fewer
 * notches), Vigil's alarm starts higher (more ticks reached), Ascesis
 * starts and hatches a smaller brood. What each does is read here, so
 * `play`, the swarm and the readouts share one rule. Pure.
 */
import { TUNING } from './tuning';
import { VOWS, type GameState, type VowId, type Vows } from './state';

/** Whether `vow` is one of the vows. */
export const isVowId = (vow: unknown): vow is VowId => (VOWS as readonly unknown[]).includes(vow);

/** The level `vow` is taken at in `vows`: 0 when not taken. */
export const vowLevel = (vows: Vows, vow: VowId): number => vows[vow] ?? 0;

/** Every level taken in `vows`, across every vow. */
export const vowLevels = (vows: Vows): number => VOWS.reduce((n, v) => n + vowLevel(vows, v), 0);

/** The vows taken in `vows`, in `VOWS`' order. */
export const vowsTaken = (vows: Vows): VowId[] => VOWS.filter((v) => vowLevel(vows, v) > 0);

/** Whether the Tree shows the vows: at least two shells defeated, counted once each. */
export const showsVows = (state: GameState): boolean => new Set(state.ladder.defeats.map((d) => d.shell)).size >= 2;

/** The highest level of `vow` fulfilled: a shell defeated under it at that level, on any shell; 0 if none. */
export const vowFulfilled = (state: Pick<GameState, 'ladder'>, vow: VowId): number => state.ladder.defeats.reduce((n, d) => Math.max(n, vowLevel(d.vows, vow)), 0);

/** The highest level of `vow` open: one past the highest fulfilled, at most `vows.levels`. */
export const vowOpen = (state: Pick<GameState, 'ladder'>, vow: VowId): number => Math.min(TUNING.vows.levels, vowFulfilled(state, vow) + 1);

/** Whether `vow` may be taken at `level` for the next attempt now: the vows shown, the level open, and not the level already taken. `permits` waits for tending. */
export const mayTakeVow = (state: GameState, vow: VowId, level: number): boolean =>
  isVowId(vow) && showsVows(state) && Number.isInteger(level) && level >= 1 && level <= vowOpen(state, vow) && vowLevel(state.nextVows, vow) !== level;

/** Whether `vow` may be set aside from the next attempt now: taken for it. The attempt now stays bound to its own until the swarm. */
export const maySetAsideVow = (state: GameState, vow: VowId): boolean => vowLevel(state.nextVows, vow) > 0;

/** `vows` with `vow` at `level`, absent at 0, in `VOWS`' order. */
const withLevel = (vows: Vows, vow: VowId, level: number): Vows =>
  Object.fromEntries(VOWS.map((v): [VowId, number] => [v, v === vow ? level : vowLevel(vows, v)]).filter(([, n]) => n > 0));

/** `state` with `vow` taken at `level` for the next attempt. */
export function takeVow(state: GameState, vow: VowId, level: number): GameState {
  if (!mayTakeVow(state, vow, level)) return state;
  return { ...state, nextVows: withLevel(state.nextVows, vow, level) };
}

/** `state` with `vow` set aside from the next attempt. */
export function setAsideVow(state: GameState, vow: VowId): GameState {
  if (!maySetAsideVow(state, vow)) return state;
  return { ...state, nextVows: withLevel(state.nextVows, vow, 0) };
}

/** What `vows` multiply the bounty by: `vows.bounty` a level, across every vow. */
export const vowBounty = (vows: Vows): number => TUNING.vows.bounty ** vowLevels(vows);

/** What `vows` multiply the shell's recovery by: `vows.recovery` a level of Adamant, compounding. */
export const vowRecovery = (vows: Vows): number => TUNING.vows.recovery ** vowLevel(vows, 'adamant');

/** The steps `vows` start her alarm higher by: `vows.alarm` a level of Vigil (spec 06, Vows in levels). */
export const vowAlarm = (vows: Vows): number => TUNING.vows.alarm * vowLevel(vows, 'vigil');

/** What `vows` multiply the brood by, at the start and in the hatching: `vows.brood` a level of Ascesis, compounding. */
export const vowBrood = (vows: Vows): number => TUNING.vows.brood ** vowLevel(vows, 'ascesis');

/** A level as the Tree writes it: I, II, III, IV… */
export const roman = (n: number): string => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n);

/**
 * One vow as the Tree reads it: its name; the level taken for the next
 * attempt and the level the attempt now is bound to (0 for none); the
 * highest level open and the highest fulfilled; what it does and multiplies
 * the bounty by at the level taken (level I before one is); and what its
 * next level opens on (`III opens when fulfilled at II`), `fulfilled at
 * III` once its top is, or null while its top is open and unfulfilled.
 */
export interface VowReadout {
  readonly vow: VowId;
  readonly name: string;
  readonly level: number;
  readonly bound: number;
  readonly open: number;
  readonly fulfilled: number;
  readonly effect: string;
  readonly bountyFactor: number;
  readonly next: string | null;
}

const NAMES: Readonly<Record<VowId, string>> = { adamant: 'Adamant', vigil: 'Vigil', ascesis: 'Ascesis' };

/** A factor to three places at most: 0.421875 reads 0.422. */
const factor = (x: number): number => Math.round(x * 1000) / 1000;

const EFFECTS: Readonly<Record<VowId, (level: number) => string>> = {
  adamant: (n) => `shell recovery ×${factor(TUNING.vows.recovery ** n)}`,
  vigil: (n) => `alarm starts at ${TUNING.vows.alarm * n}`,
  ascesis: (n) => `brood ×${factor(TUNING.vows.brood ** n)}`,
};

/** What `vow`'s next level opens on, as the Tree reads it. */
function nextOf(open: number, fulfilled: number): string | null {
  if (open < TUNING.vows.levels) return `${roman(open + 1)} opens when fulfilled at ${roman(open)}`;
  return fulfilled >= TUNING.vows.levels ? `fulfilled at ${roman(TUNING.vows.levels)}` : null;
}

/** Every vow, in `VOWS`' order, as the Tree shows it (spec 06, Pure readouts). */
export const vowReadout = (state: GameState): readonly VowReadout[] =>
  VOWS.map((vow) => {
    const level = vowLevel(state.nextVows, vow);
    const shown = Math.max(1, level);
    const [open, fulfilled] = [vowOpen(state, vow), vowFulfilled(state, vow)];
    return { vow, name: NAMES[vow], level, bound: vowLevel(state.vows, vow), open, fulfilled, effect: EFFECTS[vow](shown), bountyFactor: factor(TUNING.vows.bounty ** shown), next: nextOf(open, fulfilled) };
  });
