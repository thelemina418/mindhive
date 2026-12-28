/**
 * The swarm (spec 06, Between shells; ADR 0027): the hive leaving one shell,
 * defeated or abandoned, for the marked shell. It is a tending action by
 * hand, offered once any shell has fallen. It clears the attempt
 * (`attempt`), binds the vows taken for the next, and keeps
 * everything else, a second hive at rest among it (`second-hive.ts`), whose
 * shell it never flies to. Pure.
 */
import { afresh, within } from './shell-words';
import { fallen } from './front';
import { rolls, toSeed } from './rng';
import { highestFallen, opens, pastTheGate } from './ladder';
import { PROPYLAIA_ID, PROPYLAIA_PLACE, shellAt, shellById, shellOf, type ShellId } from './shells';
import { boundOn, lessBound, vowBrood } from './vows';
import { begunWithRegnum } from './regnum';
import { flagNow } from './grimoire';
import { ledOn } from './heroes';
import { hasWork } from './buildings';
import { attempt, attemptBees, BUILDING_KINDS, DEFAULT_ORDERS, unlined, type AttemptField, type Buildings, type Defeat, type GameState, type Orders, type Mark, type Vows } from './state';

/** Whether Swarm is offered, its cadence aside: any defeat recorded. `permits` adds the waits (tending, no report owed). */
export const showsSwarm = (state: GameState): boolean => state.ladder.defeats.length > 0;

/** The highest open shell: the one after the highest defeated, Propylaia with none. The ladder has no top: past Thaumiel the numbered shells go on. */
export function nextUp(defeats: readonly Defeat[]): ShellId {
  return shellAt(highestFallen(defeats) + 1).id;
}

/** The shell of the hive at rest, where the other never goes; null with none. */
export const restsOn = (state: Pick<GameState, 'second'>): ShellId | null => state.second?.hive?.shell ?? null;

/** The highest shell from `place` down that no other hive is on, and that isn't `but`. */
function freeFrom(place: number, state: Pick<GameState, 'second'>, but: ShellId | null = null): ShellId {
  for (let p = place; p > PROPYLAIA_PLACE; p--) {
    const { id } = shellAt(p);
    if (id !== restsOn(state) && id !== but) return id;
  }
  return PROPYLAIA_ID;
}

/** The shell a hive begun now goes to, `but` left out: the one marked by hand, else the highest open. */
export const fliesTo = (state: Pick<GameState, 'mark' | 'ladder' | 'second'>, but: ShellId | null = null): ShellId =>
  state.mark !== 'highest' && state.mark !== restsOn(state) && state.mark !== but ? state.mark : freeFrom(highestFallen(state.ladder.defeats) + 1, state, but);

/**
 * The shell the next swarm goes to now (spec 06, Marking): the one marked
 * by hand, or the highest open that no other hive is on. Read at the swarm: from a shell that stands, with the mark following,
 * it goes to the highest open shell then, a fresh start on it while it is it
 * (Made exact by #443), and the sheet that confirms it names it (`swarmsNowTo`).
 */
export const marked = (state: Pick<GameState, 'mark' | 'ladder' | 'second'>): ShellId => fliesTo(state);

/** The highest open shell as it will be once the shell attempted falls: the one above it, at the least. What the mark follows, read before the fall. */
const followed = (state: GameState): ShellId => freeFrom(Math.max(highestFallen(state.ladder.defeats), shellOf(state).place) + 1, state);

/**
 * The shell the hive swarms to once the shell attempted falls (spec 06,
 * Guardrails): the one marked by hand, or the highest open as its
 * fall leaves it, so a shell's first defeat marks the shell it opens. What
 * the Tree marks and the next hive's line names.
 */
export const swarmsTo = (state: GameState): ShellId => (state.mark === 'highest' || state.mark === restsOn(state) ? followed(state) : state.mark);

/** The mark that names `shell`: the shell the highest open will be is followed (`highest`); any other is kept by hand. */
const markFor = (state: GameState, shell: ShellId): Mark => (shell === followed(state) ? 'highest' : shell);

/** Whether the mark may be set to `shell` now: an open shell the other hive isn't on, or the one the mark follows, not marked already. */
export const mayMark = (state: GameState, shell: ShellId): boolean => shell !== restsOn(state) && (opens(state.ladder.defeats, shell) || shell === followed(state)) && markFor(state, shell) !== state.mark;

/** `state` marking `shell`. */
export const mark = (state: GameState, shell: ShellId): GameState => (mayMark(state, shell) ? { ...state, mark: markFor(state, shell) } : state);

/** Whether the hive, its shell's heart fallen, plays on toward taking its every cell (spec 06, Completion): some are left, on any shell but the gate just passed. */
export const playsOn = (state: GameState): boolean => fallen(state) && !pastTheGate(state) && Object.values(state.map.cells).some((c) => c.side === 'shell');

/** The shell `to` as a swarm from the shell attempted names it: `a fresh Gamaliel` for that one again, else its name. */
const named = (state: GameState, to: ShellId): string => (to === state.ladder.shell ? afresh(shellOf(state)) : within(shellById(to)));

/** Where a swarm by hand would fly now, in words: the shell marked, `a fresh Gamaliel` where it is the one attempted. */
export const swarmsNowTo = (state: GameState): string => named(state, marked(state));

/** The seed of the next attempt's layout, derived purely from the last: the first roll of its generator. */
export const nextSeed = (seed: number): number => toSeed(rolls(seed)() * 2 ** 32);

/**
 * What an attempt on `shell` under `vows` begins with, laid out from
 * `state`'s seed (spec 06, Swarm): a new attempt (`attempt`) with the brood
 * it starts with, Ascesis's smaller, and its honey; and the orders kept (spec 09, Bees), but for the beeline, which is cleared (spec
 * 04, The beeline), an aim of `beeline` going back to the aim it was drawn
 * over, and the limit on unrest, for a hive begins at none. Orders `state` does not hold are a new game's. The
 * swarm begins one, and so does a save whose attempt was in progress when
 * the tended hive arrived (#350), or the deeper hive (#475).
 */
export function begin(state: { readonly map: Pick<GameState['map'], 'seed'>; readonly orders: Pick<Orders, 'aim' | 'beeline'> & Partial<Orders> }, shell: ShellId, vows: Vows): Pick<GameState, AttemptField | 'orders'> {
  return {
    ...attempt(state.map.seed, shell, attemptBees(shell) * vowBrood(vows)),
    orders: { ...unlined({ ...DEFAULT_ORDERS, ...state.orders }), limit: null },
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
 * appears. Every building with work there stands at its first level (`standingOn`).
 */
export function arrive(state: GameState, shell: ShellId): GameState {
  const vows = boundOn(shell, state.ladder.defeats, state.nextVows);
  const begun = { ...begin({ ...state, map: { seed: nextSeed(state.map.seed) } }, shell, vows), buildings: standingOn(shell) };
  const moved: GameState = begunWithRegnum({ ...state, ...begun, ladder: { ...state.ladder, shell }, vows, nextVows: lessBound(state.nextVows, vows) });
  return flagNow(ledOn(moved, state), 'Swarm');
}

/** `state` swarmed by hand (spec 06, The swarm): to the marked shell, fallen or standing. */
export const swarm = (state: GameState): GameState => (showsSwarm(state) ? arrive(state, marked(state)) : state);
