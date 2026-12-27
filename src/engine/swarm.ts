/**
 * The swarm (spec 06, Between shells; ADR 0027): the hive leaving one shell,
 * defeated or abandoned, for the marked shell. With auto-swarm on it happens
 * by itself the moment a heart falls (`play`), even mid-session (#577); by
 * hand it is a tending action, offered once any shell has fallen, flying
 * straight to the marked shell. It clears the attempt (`attempt`), binds the
 * vows taken for the next, and keeps
 * everything else. Pure.
 */
import { fallen } from './front';
import { rolls, toSeed } from './rng';
import { completed, completionPays, highestFallen, opens, pastTheGate } from './ladder';
import { isBanished } from './shell-words';
import { shellAt, shellById, shellOf, type ShellId } from './shells';
import { boundOn, lessBound, vowBrood } from './vows';
import { begunWithRegnum } from './regnum';
import { flagNow } from './grimoire';
import { ledOn } from './heroes';
import { hasWork } from './buildings';
import { attempt, attemptBees, BUILDING_KINDS, DEFAULT_ORDERS, unlined, type AttemptField, type Buildings, type Defeat, type GameState, type Orders, type Mark, type Vows } from './state';

/**
 * Whether Swarm is offered by hand, its cadence aside, and auto-swarm to turn
 * on: any defeat recorded. `permits` adds the waits (tending, no report owed).
 */
export const showsSwarm = (state: GameState): boolean => state.ladder.defeats.length > 0;

/** The highest open shell: the one after the highest defeated, Propylaia with none. The ladder has no top: past Thaumiel the numbered shells go on. */
export function nextUp(defeats: readonly Defeat[]): ShellId {
  return shellAt(highestFallen(defeats) + 1).id;
}

/**
 * The shell the next swarm goes to now (spec 06, Marking): the one marked
 * by hand, or the highest open. Read at the swarm, by itself or by
 * hand: from a shell that stands, with the mark following, a swarm by hand
 * goes to the highest open shell then, a fresh start on it while it is it
 * (Made exact by #443), and Swarm's asking names it (`swarmAsks`).
 */
export const marked = (state: Pick<GameState, 'mark' | 'ladder'>): ShellId => (state.mark === 'highest' ? nextUp(state.ladder.defeats) : state.mark);

/** The highest open shell as it will be once the shell attempted falls: the one above it, at the least. What the mark follows, read before the fall. */
const followed = (state: GameState): ShellId => shellAt(Math.max(highestFallen(state.ladder.defeats), shellOf(state).place) + 1).id;

/**
 * The shell the hive swarms to once the shell attempted falls (spec 06,
 * Guardrails): the one marked by hand, or the highest open as its
 * fall leaves it, so a shell's first defeat marks the shell it opens. What
 * the Tree marks and the next hive's line names.
 */
export const swarmsTo = (state: GameState): ShellId => (state.mark === 'highest' ? followed(state) : marked(state));

/** The mark that names `shell`: the shell the highest open will be is followed (`highest`); any other is kept by hand. */
const markFor = (state: GameState, shell: ShellId): Mark => (shell === followed(state) ? 'highest' : shell);

/** Whether the mark may be set to `shell` now: an open shell, or the one the mark follows, not marked already. */
export const mayMark = (state: GameState, shell: ShellId): boolean => (opens(state.ladder.defeats, shell) || shell === followed(state)) && markFor(state, shell) !== state.mark;

/** `state` marking `shell`. */
export const mark = (state: GameState, shell: ShellId): GameState => (mayMark(state, shell) ? { ...state, mark: markFor(state, shell) } : state);

/** `state` with auto-swarm on or off. */
export const setAutoSwarm = (state: GameState, on: boolean): GameState => (showsSwarm(state) && state.autoSwarm !== on ? { ...state, autoSwarm: on } : state);

/** Whether the hive, its shell's heart fallen, plays on toward taking its every cell (spec 06, Completion): some are left, on any shell but the gate just passed. */
export const playsOn = (state: GameState): boolean => fallen(state) && !pastTheGate(state) && Object.values(state.map.cells).some((c) => c.side === 'shell');

/** The shell `to` as a swarm from the shell attempted names it: `a fresh Gamaliel` for that one again, else its name. */
const named = (state: GameState, to: ShellId): string => (to === state.ladder.shell ? `a fresh ${shellOf(state).name}` : shellById(to).name);

/** The one line Swarm asks before leaving a shell that still stands, naming where it flies (`Swarm to Samael · Gamaliel stands · no bounty`), or null from a fallen one, which it leaves at once. */
export function swarmAsks(state: GameState): string | null {
  return fallen(state) ? null : `Swarm to ${named(state, marked(state))} · ${shellOf(state).name} stands · no bounty`;
}

/**
 * What the next swarm waits for, in one line (spec 06, Guardrails: a swarm by
 * itself never surprises the player; #577): with auto-swarm on, that it goes
 * the moment the heart falls and where; with it off, that the hive stays;
 * once the heart has fallen, that it waits for the player, and what the
 * shell's completion would still pay.
 */
export function swarmLine(state: GameState): string {
  const { name } = shellOf(state);
  if (fallen(state)) {
    // A shell's first completion pays, and only then is it worth staying for.
    const more = playsOn(state) && !completed(state, state.ladder.shell) ? ` Its every cell taken pays ${completionPays(shellOf(state))} jelly, once.` : '';
    return `${isBanished(shellOf(state))}. The hive stays until you swarm.${more}`;
  }
  return state.autoSwarm ? `The moment ${name} is banished, mid-session too, the hive swarms to ${named(state, swarmsTo(state))}.` : `Once ${name} is banished the hive stays, until you swarm.`;
}

/** The seed of the next attempt's layout, derived purely from the last: the first roll of its generator. */
export const nextSeed = (seed: number): number => toSeed(rolls(seed)() * 2 ** 32);

/**
 * What an attempt on `shell` under `vows` begins with, laid out from
 * `state`'s seed (spec 06, Swarm): a new attempt (`attempt`) with the brood
 * it starts with, Ascesis's smaller, and its honey; and the orders kept (spec 09, Bees), but for the beeline, which is cleared (spec
 * 04, The beeline), an aim of `beeline` going back to the aim it was drawn
 * over, and the halt, for a hive begins at the thorns. Orders `state` does not hold are a new game's. The
 * swarm begins one, and so does a save whose attempt was in progress when
 * the tended hive arrived (#350), or the deeper hive (#475).
 */
export function begin(state: { readonly map: Pick<GameState['map'], 'seed'>; readonly orders: Pick<Orders, 'aim' | 'beeline'> & Partial<Orders> }, shell: ShellId, vows: Vows): Pick<GameState, AttemptField | 'orders'> {
  return {
    ...attempt(state.map.seed, shell, attemptBees(shell) * vowBrood(vows)),
    orders: { ...unlined({ ...DEFAULT_ORDERS, ...state.orders }), halt: false },
  };
}

/** The buildings a swarm raises as it lands on `shell` (spec 09, What lasts): each that has work there, at level 1. */
const standingOn = (shell: ShellId): Buildings => Object.fromEntries(BUILDING_KINDS.map((k) => [k, { level: hasWork(shellById(shell), k) ? 1 : 0 }])) as Record<(typeof BUILDING_KINDS)[number], { level: number }>;

/**
 * `state` arrived on `shell`: the attempt begun (`begin`) from a seed
 * derived from the last, bound to the vows taken for it (`boundOn`), which
 * are then taken no longer: a level pays once a shell; Regnum's cells held (`begunWithRegnum`). Jelly, the ladder, the
 * mark, habits, history and planet time are kept, and the Hero planned, or
 * else the same one, leads on with every ability ready (`ledOn`). The Grimoire's Swarm
 * appears. Every building with work there stands at its first level, for the
 * hive may arrive mid-session, before any tending (`standingOn`).
 */
export function arrive(state: GameState, shell: ShellId): GameState {
  const vows = boundOn(shell, state.ladder.defeats, state.nextVows);
  const begun = { ...begin({ ...state, map: { seed: nextSeed(state.map.seed) } }, shell, vows), buildings: standingOn(shell) };
  const moved: GameState = begunWithRegnum({ ...state, ...begun, ladder: { ...state.ladder, shell }, vows, nextVows: lessBound(state.nextVows, vows) });
  return flagNow(ledOn(moved, state), 'Swarm');
}

/** `state` swarmed by hand (spec 06, The swarm): to the marked shell, fallen or standing. */
export const swarm = (state: GameState): GameState => (showsSwarm(state) ? arrive(state, marked(state)) : state);
