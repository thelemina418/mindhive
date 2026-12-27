/**
 * Taking vows on the Tree (spec 06, Vows in levels; spec 09, What lasts): in
 * any tending, for the next attempt, while the shell marked is one already
 * beaten. The swarm binds them, and they are taken afresh for the attempt
 * after, since a level pays once a shell. A vow's level opens once the one
 * below it has been fulfilled on any shell. Pure.
 */
import { firstBounty } from './ladder';
import { shellById, type ShellId } from './shells';
import { swarmsTo } from './swarm';
import { TUNING } from './tuning';
import { fulfilledIn, isVowId, levelsUnpaid, vowActsOn, vowLevel, vowsTaken, withLevel } from './vows';
import { VOWS, type GameState, type VowId, type Vows } from './state';

/** The shell the vows are taken on: the one the hive swarms to next, if beaten already; else null. */
export function vowedShell(state: GameState): ShellId | null {
  const to = swarmsTo(state);
  return to !== null && state.ladder.defeats.some((d) => d.shell === to) ? to : null;
}

/** The highest level of `vow` open: one past the highest fulfilled on any shell, at most `vows.levels`. */
export const vowOpen = (state: Pick<GameState, 'ladder'>, vow: VowId): number => Math.min(TUNING.vows.levels, fulfilledIn(state.ladder.defeats, vow) + 1);

/** Whether `vow` may be taken at `level` for the next attempt now: on a shell already beaten where it is a hardship, the level open, and not the level already taken. `permits` waits for tending. */
export function mayTakeVow(state: GameState, vow: VowId, level: number): boolean {
  const on = vowedShell(state);
  return isVowId(vow) && on !== null && vowActsOn(on, vow) && Number.isInteger(level) && level >= 1 && level <= vowOpen(state, vow) && vowLevel(state.nextVows, vow) !== level;
}

/** Whether `vow` may be set aside from the next attempt now: taken for it. The attempt now stays bound to its own until the swarm. */
export const maySetAsideVow = (state: GameState, vow: VowId): boolean => vowLevel(state.nextVows, vow) > 0;

/** `state` with `vow` taken at `level` for the next attempt. */
export const takeVow = (state: GameState, vow: VowId, level: number): GameState => (mayTakeVow(state, vow, level) ? { ...state, nextVows: withLevel(state.nextVows, vow, level) } : state);

/** `state` with `vow` set aside from the next attempt. */
export const setAsideVow = (state: GameState, vow: VowId): GameState => (maySetAsideVow(state, vow) ? { ...state, nextVows: withLevel(state.nextVows, vow, 0) } : state);

/** A level as the Tree writes it: I, II, III, IV… */
export const roman = (n: number): string => ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] ?? String(n);

/**
 * One vow as the Tree reads it, on the shell marked: its name; the level
 * taken for the next attempt and the level the attempt now is bound to (0 for
 * none); the highest level open; what it does at the level taken (before one is, the level
 * bound, else level I), and the royal jelly that pays, 0 once fulfilled on the shell;
 * what its next level opens on (`III opens when fulfilled at II`) while one
 * is left; and whether it is a hardship on the shell at all.
 */
export interface VowReadout {
  readonly vow: VowId;
  readonly name: string;
  readonly level: number;
  readonly bound: number;
  readonly open: number;
  readonly acts: boolean;
  readonly effect: string;
  readonly pays: number;
  readonly next: string | null;
}

const NAMES: Readonly<Record<VowId, string>> = { adamant: 'Adamant', vigil: 'Vigil', ascesis: 'Ascesis' };

/** A factor to three places at most: 0.421875 reads 0.422. */
const factor = (x: number): number => Math.round(x * 1000) / 1000;

const EFFECTS: Readonly<Record<VowId, (level: number) => string>> = {
  adamant: (n) => `shell recovery ×${factor(TUNING.vows.recovery ** n)}`,
  vigil: (n) => `unrest starts at ${TUNING.vows.unrest * n}`,
  ascesis: (n) => `brood ×${factor(TUNING.vows.brood ** n)}`,
};

/** The vows an attempt is bound to, by name and level: `Adamant I · Vigil II`; null with none. */
export const boundWords = (vows: Vows): string | null => {
  const taken = vowsTaken(vows);
  return taken.length === 0 ? null : taken.map((v) => `${NAMES[v]} ${roman(vowLevel(vows, v))}`).join(' · ');
};

/** The vows as the Tree shows them: the shell they are taken on, and each of them there. */
export interface VowsReadout {
  readonly shell: string;
  readonly vows: readonly VowReadout[];
}

/** Every vow on the shell marked, in `VOWS`' order; null while that is no shell beaten, when none can be taken. */
export function vowReadout(state: GameState): VowsReadout | null {
  const on = vowedShell(state);
  if (on === null) return null;
  const vows = VOWS.map((vow): VowReadout => {
    const level = vowLevel(state.nextVows, vow);
    const bound = vowLevel(state.vows, vow);
    const shown = Math.max(1, level || bound);
    const open = vowOpen(state, vow);
    return {
      vow,
      name: NAMES[vow],
      level,
      bound,
      open,
      acts: vowActsOn(on, vow),
      effect: EFFECTS[vow](shown),
      pays: levelsUnpaid(state.ladder.defeats, on, { [vow]: shown }) * firstBounty(shellById(on)),
      next: open < TUNING.vows.levels ? `${roman(open + 1)} opens when fulfilled at ${roman(open)}` : null,
    };
  });
  return { shell: shellById(on).name, vows };
}
