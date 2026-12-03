/**
 * Habits and intentions (03-cadence.md, Habits; Almanac): the real-world
 * practices focus is credited to, and the player's daily targets. Real-life
 * progress, never reset (ADR-0002). Pure.
 */
import type { Planet } from './hive';
import { activeHabits, habitById } from './habit-lookups';
import type { GameState, Habit } from './state';

/** The planets open from the start, before any sanctum is conquered. */
const OPENING_PLANETS: readonly Planet[] = ['Sun', 'Moon'];

/**
 * The unsealed planets: ☉ and ☽ from the start, then each planet whose
 * sanctum has been conquered, in the order unsealed. A habit is attuned only
 * to one of them (`attunablePlanets`).
 */
export function unsealedPlanets(state: Pick<GameState, 'unsealed'>): readonly Planet[] {
  return [...OPENING_PLANETS, ...state.unsealed.filter((p) => !OPENING_PLANETS.includes(p))];
}

const isUnsealed = (state: GameState, planet: Planet) => unsealedPlanets(state).includes(planet);

/**
 * Whether the one-time Re-attunement is open: owed by an old save, and some
 * habit still breaks the rules. A save whose only breach was a habit on ☉
 * keeps the rules since ADR 0013, so its Re-attunement stays closed.
 */
export const reattunementOpen = (state: Pick<GameState, 'reattunement' | 'habits'>): boolean => state.reattunement && !habitsComply(state);

/** Whether a planet's practice may change now: in the bivouac, or while the one-time Re-attunement is open. */
export const practiceMayChange = (state: GameState): boolean => state.bivouac || reattunementOpen(state);

/** Whether an active habit other than `except` is attuned to `planet`. */
const holdsHabit = (state: GameState, planet: Planet, except?: string): boolean =>
  activeHabits(state).some((h) => h.planet === planet && h.id !== except);

/**
 * Whether `planet` may take a habit now (ADR 0011, 0013): unsealed, holding
 * no other habit (`except` is the habit taking it), and either the practice
 * may change (`practiceMayChange`) or the planet has held no habit since the
 * last bivouac.
 */
const mayTake = (state: GameState, planet: Planet, except?: string): boolean =>
  isUnsealed(state, planet) &&
  !holdsHabit(state, planet, except) &&
  (practiceMayChange(state) || !state.heldSinceBivouac.includes(planet));

/**
 * The planets a new habit may be attuned to now (ADR 0011, 0013), in the
 * order unsealed, ☉ among them: a planet holding a habit never; and outside
 * the bivouac, only a planet that has held none since it.
 */
export const attunablePlanets = (state: GameState): readonly Planet[] => unsealedPlanets(state).filter((p) => mayTake(state, p));

/** Whether the archived habit `id` may be restored now: its planet may take it (`restoreHabit`). */
export function mayRestore(state: GameState, id: string): boolean {
  const habit = habitById(state, id);
  return !!habit?.archived && mayTake(state, habit.planet, id);
}

/** Whether the active `habit` breaks the rules (ADR 0011): it shares its planet with another active habit. */
export const breaksRules = (state: Pick<GameState, 'habits'>, habit: Habit): boolean =>
  activeHabits(state).some((h) => h.id !== habit.id && h.planet === habit.planet);

/** Whether the habits keep the rules: each planet, ☉ included, holds at most one (ADR 0011, 0013). */
export const habitsComply = (state: Pick<GameState, 'habits'>): boolean => activeHabits(state).every((h) => !breaksRules(state, h));

/**
 * `next` with `planet` recorded as having held a habit since the bivouac
 * (outside it), and the one-time Re-attunement closed once the habits comply.
 */
function attuned(next: GameState, planet: Planet | null): GameState {
  const held = planet && !next.bivouac && !next.heldSinceBivouac.includes(planet) ? [...next.heldSinceBivouac, planet] : next.heldSinceBivouac;
  const reattunement = next.reattunement && !habitsComply(next);
  return { ...next, heldSinceBivouac: held, reattunement };
}

/** The id `createHabit` will give the next habit made. */
export const nextHabitId = (state: GameState): string => `h${state.habitCount + 1}`;

/** Whether `minutes` is a daily intention the player may set: whole minutes, 1 to a day's worth. */
export const isIntention = (minutes: number): boolean => Number.isInteger(minutes) && minutes >= 1 && minutes <= 24 * 60;

/** Whether `name` (trimmed) is taken by a habit other than `except`, ignoring case. */
export const nameTaken = (state: Pick<GameState, 'habits'>, name: string, except?: string): boolean =>
  state.habits.some((h) => h.id !== except && h.name.trim().toLowerCase() === name.trim().toLowerCase());

/** Whether a habit named `name` may be made on `planet`: a name, not taken, and a planet that may take a habit now. */
export const mayCreate = (state: GameState, name: string, planet: Planet): boolean => !!name.trim() && !nameTaken(state, name) && mayTake(state, planet);

/**
 * Makes a habit named `name` (trimmed) attuned to `planet`. Refused for an
 * empty name, a name another habit has (ignoring case), or a planet that may
 * not take a habit now (`attunablePlanets`).
 */
export function createHabit(state: GameState, name: string, planet: Planet): GameState {
  const trimmed = name.trim();
  if (!mayCreate(state, name, planet)) return state;
  const habit: Habit = { id: nextHabitId(state), name: trimmed, planet, archived: false };
  return attuned({ ...state, habits: [...state.habits, habit], habitCount: state.habitCount + 1 }, planet);
}

/** Whether habit `id` may be renamed `name`: a known habit, and a name no other habit has. */
export const mayRename = (state: GameState, id: string, name: string): boolean => !!name.trim() && !!habitById(state, id) && !nameTaken(state, name, id);

/**
 * Renames a habit to `name` (trimmed). Its id, planet, intention and history
 * are untouched. Refused for an unknown habit, an empty name, or a name another
 * habit already has (trimmed, ignoring case).
 */
export function renameHabit(state: GameState, id: string, name: string): GameState {
  const trimmed = name.trim();
  if (!mayRename(state, id, name)) return state;
  return { ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, name: trimmed } : h)) };
}

/** Whether habit `id` may be re-attuned to `planet` now: a known habit, another planet, while practice may change, and a planet that may take it. */
export function mayReattune(state: GameState, id: string, planet: Planet): boolean {
  const habit = habitById(state, id);
  return !!habit && habit.planet !== planet && practiceMayChange(state) && mayTake(state, planet, id);
}

/**
 * Re-attunes a habit to `planet`, only in the bivouac or while the one-time
 * Re-attunement is open (ADR 0011). Earned planet time stays with the old
 * planet; only the link moves. Refused for an unknown habit, its own planet,
 * a sealed planet, or one holding another habit.
 */
export function reattune(state: GameState, id: string, planet: Planet): GameState {
  const habit = habitById(state, id);
  if (!habit || !mayReattune(state, id, planet)) return state;
  return attuned({ ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, planet } : h)) }, habit.archived ? null : planet);
}

/** Whether habit `id`'s intention may be set to `minutes`: a known habit, and an intention or none. */
export const mayIntend = (state: GameState, id: string, minutes: number | null): boolean => !!habitById(state, id) && (minutes === null || isIntention(minutes));

/** Sets a habit's daily intention in minutes, or clears it with null. Planning only: the hive is untouched. */
export function setIntention(state: GameState, id: string, minutes: number | null): GameState {
  if (!mayIntend(state, id, minutes)) return state;
  const { [id]: _old, ...others } = state.intentions;
  if (minutes === null) return { ...state, intentions: others };
  return { ...state, intentions: { ...others, [id]: minutes } };
}

/** Whether habit `id` may be archived: a known habit, not archived already. */
export const mayArchive = (state: GameState, id: string): boolean => habitById(state, id)?.archived === false;

/**
 * Archives a habit: it leaves the plan sheet and the Almanac's rows, and a
 * plan naming it loses its habit. Its history, intention and planet time are
 * kept (ADR-0002). Refused for an unknown or already archived habit.
 */
export function archiveHabit(state: GameState, id: string): GameState {
  if (!mayArchive(state, id)) return state;
  const plan = state.plan.habit === id ? { ...state.plan, habit: null } : state.plan;
  return attuned({ ...state, plan, habits: state.habits.map((h) => (h.id === id ? { ...h, archived: true } : h)) }, null);
}

/**
 * Restores an archived habit as it was. Its planet must be one that may take
 * a habit now, as for a new habit (ADR 0011). Refused for an unknown habit or
 * one not archived.
 */
export function restoreHabit(state: GameState, id: string): GameState {
  const habit = habitById(state, id);
  if (!habit || !mayRestore(state, id)) return state;
  return attuned({ ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, archived: false } : h)) }, habit.planet);
}
