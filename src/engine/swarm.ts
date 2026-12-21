/**
 * The swarm (spec 06, Between shells; ADR 0027): the hive leaving one shell,
 * defeated or abandoned, for the scouted shell. It happens by itself the
 * moment a heart falls with a shell scouted (`play`), even mid-session; by
 * hand it is a tending action, offered once any shell has fallen, flying
 * straight to the scouted shell. It clears the attempt (`attempt`), binds the
 * vows taken for the next, moves the habits re-attuned (ADR 0028), lands the
 * kit, and keeps everything else. Pure.
 */
import { fallen } from './front';
import { rolls, toSeed } from './rng';
import { highestFallen, opens } from './ladder';
import { shellAt, shellById, shellOf, type ShellId } from './shells';
import { startingBrood, startingHoney } from './queen';
import { vowBrood } from './vows';
import { heldNow } from './habits';
import { landKit } from './kit';
import { begunWithVirtues } from './regnum';
import { add, D } from './num';
import { flagNow } from './grimoire';
import { attempt, DEFAULT_ORDERS, unlined, type AttemptField, type Defeat, type GameState, type Orders, type Queen, type Scout, type Vows } from './state';

/**
 * Whether Swarm is offered by hand, its cadence aside: any defeat recorded.
 * `permits` adds the waits (tending, no report owed) and that a shell is
 * scouted (`maySwarm`).
 */
export const showsSwarm = (state: GameState): boolean => state.ladder.defeats.length > 0;

/** The highest open shell: the one after the highest defeated, Propylaia with none. The ladder has no top: past Thaumiel the numbered shells go on. */
export function nextUp(defeats: readonly Defeat[]): ShellId {
  return shellAt(highestFallen(defeats) + 1).id;
}

/**
 * The shell the next swarm goes to now (spec 06, Scouting): the one scouted
 * by hand, none, or the highest open. Read at the swarm, by itself or by
 * hand: from a shell that stands, with the scout following, a swarm by hand
 * goes to the highest open shell then, a fresh start on her while she is it
 * (Made exact by #443), and Swarm's asking names it (`swarmAsks`).
 */
export const scouted = (state: Pick<GameState, 'scout' | 'ladder'>): ShellId | null => (state.scout === 'highest' ? nextUp(state.ladder.defeats) : state.scout === 'none' ? null : state.scout);

/** The highest open shell as it will be once the shell attempted falls: the one above her, at the least. What the scout follows, read before the fall. */
const followed = (state: GameState): ShellId => shellAt(Math.max(highestFallen(state.ladder.defeats), shellOf(state).place) + 1).id;

/**
 * The shell the hive swarms to when the shell attempted falls (spec 06,
 * Guardrails): the one scouted by hand, none, or the highest open as her
 * fall leaves it, so a shell's first defeat scouts the shell it opens. What
 * the Tree marks, the Swarm line names and the kit is packed for.
 */
export const swarmsTo = (state: GameState): ShellId | null => (state.scout === 'highest' ? followed(state) : scouted(state));

/** The scout that names `shell` (null for none): the shell the highest open will be is followed (`highest`); any other is kept by hand. */
const scoutFor = (state: GameState, shell: ShellId | null): Scout => (shell === null ? 'none' : shell === followed(state) ? 'highest' : shell);

/** Whether the scout may be set to `shell` (null for none) now: an open shell, the one the scout follows, or none, not scouted already. */
export const mayScout = (state: GameState, shell: ShellId | null): boolean => (shell === null || opens(state.ladder.defeats, shell) || shell === followed(state)) && scoutFor(state, shell) !== state.scout;

/** `state` scouting `shell`, or none. */
export const scout = (state: GameState, shell: ShellId | null): GameState => (mayScout(state, shell) ? { ...state, scout: scoutFor(state, shell) } : state);

/** Whether Swarm may be taken by hand, its cadence aside: offered, and a shell scouted to fly to. With none it asks for one. */
export const maySwarm = (state: GameState): boolean => showsSwarm(state) && scouted(state) !== null;

/** The shell `to` as a swarm from the shell attempted names it: `a fresh Gamaliel` for her own, else its name. */
const named = (state: GameState, to: ShellId): string => (to === state.ladder.shell ? `a fresh ${shellOf(state).name}` : shellById(to).name);

/** The one line Swarm asks before leaving a shell that still stands, naming where it flies (`Swarm to Samael · Gamaliel stands · no bounty`), or null from a fallen one, which it leaves at once, and with none scouted. */
export function swarmAsks(state: GameState): string | null {
  const to = scouted(state);
  return fallen(state) || to === null ? null : `Swarm to ${named(state, to)} · ${shellOf(state).name} stands · no bounty`;
}

/**
 * The tending panel's Swarm line (spec 06, Guardrails, as revised: a swarm
 * by itself never surprises the player): where the hive goes and when.
 * Before the fall, `Swarms to Samael when Gamaliel falls` (`… to a fresh
 * Gamaliel …` when she is the one scouted), or `Stays when Gamaliel falls`
 * with none; after it, `Swarm to Samael`, or `Scout a shell to swarm` with
 * none.
 */
export function swarmLine(state: GameState): string {
  const to = swarmsTo(state);
  const here = shellOf(state).name;
  const where = to === null ? null : named(state, to);
  if (fallen(state)) return where === null ? 'Scout a shell to swarm' : `Swarm to ${where}`;
  return where === null ? `Stays when ${here} falls` : `Swarms to ${where} when ${here} falls`;
}

/** The seed of the next attempt's layout, derived purely from the last: the first roll of its generator. */
export const nextSeed = (seed: number): number => toSeed(rolls(seed)() * 2 ** 32);

/**
 * What an attempt on `shell` under `vows` begins with, laid out from
 * `state`'s seed (spec 06, Swarm): a new attempt (`attempt`) of Fecund's
 * brood, Ascesis's smaller; Viaticum's honey beside its own; a new
 * attempt's caste mix, the aim kept, and the beeline cleared (spec 04, The
 * beeline), an aim of `beeline` going back to the aim it was drawn over; and Temenos's mark, unspent, if she holds it. The
 * swarm begins one, and so does a save whose attempt was in progress when
 * the tended hive arrived (#350).
 */
export function begin(state: { readonly map: Pick<GameState['map'], 'seed'>; readonly queen: Queen; readonly orders: Pick<Orders, 'aim' | 'beeline'> }, shell: ShellId, vows: Vows): Pick<GameState, AttemptField | 'orders'> {
  const { queen } = state;
  const begun = attempt(state.map.seed, shell, startingBrood(queen) * vowBrood(vows));
  return {
    ...begun,
    honey: add(begun.honey, D(startingHoney(queen))),
    // The caste mix starts as a new attempt's (spec 04, The tended hive, Orders); the aim is kept, the beeline cleared.
    orders: unlined({ ...DEFAULT_ORDERS, aim: state.orders.aim, beeline: state.orders.beeline }),
    temenos: queen.temenos > 0 ? 'unspent' : 'none',
  };
}

/**
 * `state` arrived on `shell`: the attempt begun (`begin`) from a seed
 * derived from the last, under the vows taken for it, which are bound now
 * and kept for the next; the kit landed (`landKit`); the habits re-attuned
 * on the Tree moved to their planets, and the planets held since the swarm
 * starting again from those holding a habit now. Jelly, the ladder, the
 * scout, habits, history and planet time are kept. The Grimoire's Swarm
 * appears.
 */
export function arrive(state: GameState, shell: ShellId): GameState {
  const begun = begin({ ...state, map: { seed: nextSeed(state.map.seed) } }, shell, state.nextVows);
  const habits = state.habits.map((h) => (state.attuning[h.id] !== undefined && !h.archived ? { ...h, planet: state.attuning[h.id]! } : h));
  const moved: GameState = begunWithVirtues({ ...state, ...begun, ladder: { ...state.ladder, shell }, vows: state.nextVows, habits, attuning: {} });
  return flagNow({ ...moved, ...landKit(moved, state.kit), heldSinceSwarm: heldNow(moved) }, 'Swarm');
}

/** `state` swarmed by hand (spec 06, The swarm): to the scouted shell, fallen or standing. The very same state with none scouted. */
export function swarm(state: GameState): GameState {
  const to = scouted(state);
  if (!showsSwarm(state) || to === null) return state;
  return arrive(state, to);
}
