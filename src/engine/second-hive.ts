/**
 * The second hive (spec 09, The second hive; ADR 0040; #602): a slot bought
 * once with royal jelly holds a hive at rest beside the one that plays. At
 * rest nothing of it changes. Each has its own shell, Hero, vow, honey,
 * bees, buildings, Works, unrest and plan for the hive after it, and the two
 * never share a shell or a Hero; royal jelly, Queen powers, renown and all
 * else is the player's, and both hives'. They change places by hand in
 * tending, and by themselves once in a session, when the one playing is done
 * (`takesOver`). Pure.
 */
import { fallen } from './front';
import { gte, sub } from './num';
import { toSeed } from './rng';
import { PROPYLAIA_ID, type ShellId } from './shells';
import { cooled } from './hero-rules';
import { fallOf } from './ladder';
import { heldNow } from './replay';
import { reportStart } from './report';
import { arrive, fliesTo, nextSeed, playsOn } from './swarm';
import { type FirstHalf, type GameState, type RestingHive, type SwapsAt } from './state';
import { TUNING } from './tuning';

/** The royal jelly the slot costs. */
export const slotPrice = (): number => TUNING.second.price;

/** Whether the slot is on offer: not bought yet, once a shell has fallen. */
export const offersSlot = (state: Pick<GameState, 'second' | 'ladder'>): boolean => state.second === null && state.ladder.defeats.length > 0;

/** Whether the old comb that is the slot is seen at the crossroads (#693): from the second hollow freed, or once the jelly covers it. At the first there is enough to take in. */
export const showsComb = (state: GameState): boolean => offersSlot(state) && (mayBuySlot(state) || new Set(state.ladder.defeats.map((d) => d.shell)).size > 1);

/** Whether the slot may be bought now. */
export const mayBuySlot = (state: GameState): boolean => offersSlot(state) && gte(state.jelly, slotPrice());

/** `state` with the slot paid for, empty. */
export const buySlot = (state: GameState): GameState => ({ ...state, jelly: sub(state.jelly, slotPrice()), second: { hive: null, swapsAt: 'fall', slot: 0 } });

/** `state` as its hive rests: all that is its own. */
export const atRest = ({ ladder, heroes, vow, nextVow, mark, orders, honey, pollen, map, buildings, combs, regnum, woken, levels, groundworks, hero, abilities, research, wax, husks, hive }: GameState): RestingHive => ({
  shell: ladder.shell,
  next: heroes.next,
  vow,
  nextVow,
  mark,
  orders,
  honey,
  pollen,
  map,
  buildings,
  combs,
  regnum,
  woken,
  levels,
  groundworks,
  hero,
  abilities,
  research,
  wax,
  husks,
  hive,
});

/** `state` with `resting` playing, whatever hive it had left out. */
export function playing(state: GameState, { shell, next, ...own }: RestingHive): GameState {
  return { ...state, ...own, ladder: { ...state.ladder, shell }, heroes: { ...state.heroes, next } };
}

/** The slot that `slot` is not. */
const otherSlot = (slot: 0 | 1): 0 | 1 => (slot === 0 ? 1 : 0);

/** `state` with its two hives changed about, each still in its own slot; the same state with one. */
export function swapped(state: GameState): GameState {
  const { second } = state;
  return second?.hive ? { ...playing(state, second.hive), second: { ...second, hive: atRest(state), slot: otherSlot(second.slot) } } : state;
}

/** Whether a second hive may be begun: its slot is empty. */
export const mayBeginSecond = (state: GameState): boolean => state.second !== null && state.second.hive === null;

/** The shell a second hive would begin on: the one marked, or the highest open but the one the first is on. */
export const secondTo = (state: GameState): ShellId => fliesTo(state, state.ladder.shell);

/**
 * `state` as Plan reads it while it is the second hive that is planned
 * (#605): the first at rest already, so its shell and its Hero are taken,
 * and nothing playing yet. For reading alone: what is chosen acts on
 * `state` itself, whose plan it is.
 */
export function planningSecond(state: GameState): GameState {
  if (!mayBeginSecond(state)) return state;
  return { ...state, mark: secondTo(state), hero: null, vow: 0, ladder: { ...state.ladder, shell: PROPYLAIA_ID }, second: { ...state.second!, hive: atRest(state) } };
}

/**
 * `state` with a second hive begun as it was planned (the shell marked, the
 * vow taken and the Hero planned), playing in the empty slot, the first at rest as it stood
 * with its plan begun afresh. The Hero who leads the first stays with it: a
 * second with no other planned begins with none, and one may be chosen in
 * the tending it begins in.
 */
export function beginSecond(state: GameState): GameState {
  if (!mayBeginSecond(state)) return state;
  const first = atRest({ ...state, mark: 'highest', nextVow: false, heroes: { ...state.heroes, next: null } });
  // Its ground is laid out from a seed of its own: the first hive's next swarm takes the one after the first's.
  const apart: GameState = { ...state, hero: null, map: { ...state.map, seed: toSeed(nextSeed(state.map.seed) ^ 0x2545f491) }, second: { ...state.second!, hive: first, slot: otherSlot(state.second!.slot) } };
  return arrive(apart, secondTo(state));
}

/** `state` with the hives set to change places at `at`. */
export const setSwapsAt = (state: GameState, at: SwapsAt): GameState => (state.second === null ? state : { ...state, second: { ...state.second, swapsAt: at } });

/** Whether `state`'s hive has something left to do: its shell stands, or cells of it are left to take. */
const goesOn = (state: GameState): boolean => !fallen(state) || playsOn(state);

/** Whether the hive at rest would take over at the heart's fall (`fall`: it stands itself, and the player has it so) or at the last cell (`last`: it has something left to do). */
function takesOver(state: GameState, at: SwapsAt): boolean {
  const { second } = state;
  if (!second?.hive) return false;
  const other = playing(state, second.hive);
  return at === 'fall' ? second.swapsAt === 'fall' && !fallen(other) : goesOn(other);
}

/** The shell of the hive that would take over from the one playing when it is next done, or null: with none at rest, none that has anything left to do, or one that has taken over in this session already. */
export function takesOverNext(state: GameState): ShellId | null {
  if (halfOf(state) !== undefined || !goesOn(state)) return null;
  return (!fallen(state) && takesOver(state, 'fall')) || takesOver(state, 'last') ? state.second!.hive!.shell : null;
}

/** The run being played: the session's or breather's, or, while its away time is being answered for, the session's just ended. */
const ranFrom = (state: GameState) => state.session.from ?? (state.honesty === null ? null : (state.report?.from ?? null));
const halfOf = (state: GameState): FirstHalf | undefined => state.session.half ?? (state.honesty === null ? undefined : state.report?.half);

/**
 * `state`, its hive just done (its shell's heart taken, or `last` its last
 * cell), with the other hive in its place where that takes over, else as it
 * is. What the first played of the session is kept for the return report
 * (`FirstHalf`), whose start is then the other as it stood. Once a session:
 * a report tells of two hives and no more.
 */
export function changedOver(state: GameState, at: SwapsAt): GameState {
  if (halfOf(state) !== undefined || !takesOver(state, at)) return state;
  const other = swapped(state);
  const from = ranFrom(state);
  if (from === null) return other;
  const { changes, fellAt, played } = state.hive;
  const half: FirstHalf = {
    shell: state.ladder.shell,
    defeat: fallOf(state),
    fellAt: fellAt ?? played,
    from,
    to: reportStart(state),
    changes: changes.filter((c) => c.step > from.played),
    before: changes.filter((c) => c.step <= from.played),
    held: heldNow(state),
  };
  const told = { half, from: reportStart(other) };
  return other.session.from !== null ? { ...other, session: { ...other.session, ...told } } : { ...other, report: { ...other.report!, ...told } };
}

/** `after`, played from `before` for `seconds` of focus, with the cooldowns of each hive's Hero run down by the part of it that hive played. */
export function cooledBy(before: GameState, after: GameState, seconds: number): GameState {
  const [was, rests] = [before.second?.hive, after.second?.hive];
  if (!was || !rests || was.shell === rests.shell) return { ...after, hero: cooled(after.hero, seconds) };
  const since = Math.min(seconds, after.hive.played - was.hive.played);
  return { ...after, hero: cooled(after.hero, since), second: { ...after.second!, hive: { ...rests, hero: cooled(rests.hero, seconds - since) } } };
}
