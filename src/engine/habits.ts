/**
 * Habits and intentions (03-cadence.md, Habits; Almanac): the real-world
 * practices focus is credited to, and the player's daily targets. Real-life
 * progress, never reset (ADR 0002). Pure.
 */
import { PLANETS, type Planet } from './planets';
import { activeHabits, habitById } from './habit-lookups';
import type { GameState, Habit } from './state';

/** Whether an active habit other than `except` is attuned to `planet`. */
const holdsHabit = (state: GameState, planet: Planet, except?: string): boolean =>
  activeHabits(state).some((h) => h.planet === planet && h.id !== except);

/**
 * Whether `planet` may take a habit now (ADR 0011, 0013): holding no other
 * habit (`except` is the habit taking it), and, outside the bivouac, having
 * held none since the bivouac was last left. In the bivouac, where a planet's
 * practice may change, any planet holding no other habit may (spec 06).
 */
const mayTake = (state: GameState, planet: Planet, except?: string): boolean =>
  !holdsHabit(state, planet, except) && (state.bivouac !== null || !state.heldSinceBivouac.includes(planet));

/** The planets holding an active habit, in Tree order: what `heldSinceBivouac` is as the bivouac is left. */
export const heldNow = (state: GameState): readonly Planet[] => PLANETS.filter((p) => holdsHabit(state, p));

/**
 * The planets a new habit may be attuned to now (ADR 0011, 0013), in Tree
 * order, ☉ among them: a planet holding a habit never; and outside the
 * bivouac, only a planet that has held none since it.
 */
export const attunablePlanets = (state: GameState): readonly Planet[] => PLANETS.filter((p) => mayTake(state, p));

/** Whether the archived habit `id` may be restored now: its planet may take it (`restoreHabit`). */
export function mayRestore(state: GameState, id: string): boolean {
  const habit = habitById(state, id);
  return !!habit?.archived && mayTake(state, habit.planet, id);
}

/** `next` with `planet` recorded as having held a habit since the bivouac. In the bivouac the record waits for leaving it (`heldNow`). */
function attuned(next: GameState, planet: Planet | null): GameState {
  if (next.bivouac !== null) return next;
  const held = planet && !next.heldSinceBivouac.includes(planet) ? [...next.heldSinceBivouac, planet] : next.heldSinceBivouac;
  return { ...next, heldSinceBivouac: held };
}

/** Whether habit `id` may move to `planet` now (ADR 0011): in the bivouac only, an active habit, and a planet holding no other. */
export function mayReattune(state: GameState, id: string, planet: Planet): boolean {
  const habit = habitById(state, id);
  return state.bivouac !== null && habit?.archived === false && habit.planet !== planet && mayTake(state, planet, id);
}

/**
 * Moves habit `id` to `planet` (ADR 0011). Its history, intention and every
 * planet's time stay where they are (ADR 0002): only the sessions to come
 * level the new planet. Refused outside the bivouac (`mayReattune`).
 */
export function reattuneHabit(state: GameState, id: string, planet: Planet): GameState {
  if (!mayReattune(state, id, planet)) return state;
  return attuned({ ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, planet } : h)) }, planet);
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
 * kept (ADR 0002). Refused for an unknown or already archived habit.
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
