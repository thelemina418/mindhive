/**
 * Taking vows on the Tree (spec 06, Vows in levels; spec 09, What lasts): at
 * any time, a session's too (#586), for the next attempt, while the shell marked is one already
 * beaten. The swarm binds them, and they are taken afresh for the attempt
 * after, since a level pays once a shell. A vow's level opens once the one
 * below it has been fulfilled on any shell. Pure.
 */
import { vowBounty } from './ladder';
import { MAKES } from './lever-readout';
import { planetOf, queenGives } from './levers';
import { offered } from './queen';
import { shellById, type ShellId } from './shells';
import { swarmsTo } from './swarm';
import { TUNING } from './tuning';
import { BINDS, boundQueen, fulfilledIn, isVowId, vowActsOn, vowLevel, vowsTaken, withLevel } from './vows';
import { VOWS, type GameState, type VowId, type Vows } from './state';

/** The shell the vows are taken on: the one the hive swarms to next, if beaten already; else null. */
export function vowedShell(state: GameState): ShellId | null {
  const to = swarmsTo(state);
  return state.ladder.defeats.some((d) => d.shell === to) ? to : null;
}

/** The highest level of `vow` open: one past the highest fulfilled on any shell, at most `vows.levels`. */
export const vowOpen = (state: Pick<GameState, 'ladder'>, vow: VowId): number => Math.min(TUNING.vows.levels, fulfilledIn(state.ladder.defeats, vow) + 1);

/** Whether `vow` may be taken at `level` for the next attempt now: on a shell already beaten where it is a hardship, the level open, and not the level already taken. */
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
 * none); the highest level open; whether it is a hardship on the shell at
 * all; its hardship in a word and a figure (`shell recovery`, `×1.96`) at the
 * level taken (before one is, the level bound, else level I); what it takes
 * from the Queen powers held, by lever, at that level (`strike`, `÷5.2`); the royal
 * jelly that pays, 0 once fulfilled on the shell, null on one not banished
 * yet, where none is taken; and what its next level opens on (`III opens
 * after II`, once a shell has fallen under it), null once every level is open.
 */
export interface VowReadout {
  readonly vow: VowId;
  readonly name: string;
  readonly level: number;
  readonly bound: number;
  readonly open: number;
  readonly acts: boolean;
  readonly word: string;
  readonly figure: string;
  readonly takes: readonly { readonly word: string; readonly figure: string }[];
  readonly pays: number | null;
  readonly next: string | null;
}

/** A vow's name, as every readout shows it. */
export const VOW_NAME: Readonly<Record<VowId, string>> = { adamant: 'Adamant', vigil: 'Vigil', ascesis: 'Ascesis' };

/** A factor to three places at most: 0.421875 reads 0.422. */
const factor = (x: number): string => `×${Math.round(x * 1000) / 1000}`;

/** What a vow makes harder, and by how much at a level. */
const HARDSHIP: Readonly<Record<VowId, { readonly word: string; readonly at: (level: number) => string }>> = {
  adamant: { word: 'shell recovery', at: (n) => factor(TUNING.vows.recovery ** n) },
  vigil: { word: 'unrest', at: (n) => `+${TUNING.vows.unrest * n}` },
  ascesis: { word: 'brood', at: (n) => factor(TUNING.vows.brood ** n) },
};

/** A divisor as it is read: to a tenth under ten, whole from there. */
const divisor = (x: number): string => `÷${x < 9.95 ? Math.round(x * 10) / 10 : Math.round(x)}`;

/** What `vow` at `level` divides each lever its Queen powers strengthen by, of those held now: none held, nothing to take. */
const takenFrom = (state: GameState, vow: VowId, level: number): VowReadout['takes'] => {
  const left = boundQueen(state.queen, { [vow]: level });
  return offered(state)
    .filter((kind) => BINDS[vow].includes(planetOf(kind)) && state.queen[planetOf(kind)] > 0)
    .map((kind) => ({ word: MAKES[kind].word, figure: divisor(queenGives(state.queen, planetOf(kind)) / queenGives(left, planetOf(kind))) }));
};

/** The vows an attempt is bound to, by name and level: `Adamant I · Vigil II`; null with none. */
export const boundWords = (vows: Vows): string | null => {
  const taken = vowsTaken(vows);
  return taken.length === 0 ? null : taken.map((v) => `${VOW_NAME[v]} ${roman(vowLevel(vows, v))}`).join(' · ');
};

/** The vows as the Tree shows them: the shell marked, whether it is one already banished, where they may be taken, and each of them there. */
export interface VowsReadout {
  readonly shell: string;
  readonly beaten: boolean;
  readonly vows: readonly VowReadout[];
}

/** Every vow on the shell marked, in `VOWS`' order: read there even while it isn't beaten and none can be taken (#586). */
export function vowReadout(state: GameState): VowsReadout {
  const on = swarmsTo(state);
  const beaten = vowedShell(state) !== null;
  const vows = VOWS.map((vow): VowReadout => {
    // Those taken wait while a shell not beaten is marked: the next attempt has none.
    const level = beaten ? vowLevel(state.nextVows, vow) : 0;
    const bound = vowLevel(state.vows, vow);
    const shown = Math.max(1, level || bound);
    const open = vowOpen(state, vow);
    return {
      vow,
      name: VOW_NAME[vow],
      level,
      bound,
      open,
      acts: vowActsOn(on, vow),
      word: HARDSHIP[vow].word,
      figure: HARDSHIP[vow].at(shown),
      takes: takenFrom(state, vow, shown),
      pays: beaten ? vowBounty(shellById(on), state.ladder.defeats, vow, shown) : null,
      next: open < TUNING.vows.levels ? `${roman(open + 1)} opens after ${roman(open)}` : null,
    };
  });
  return { shell: shellById(on).name, beaten, vows };
}
