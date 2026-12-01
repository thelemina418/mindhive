/**
 * Habits and intentions (03-cadence.md, Habits; Almanac): the real-world
 * practices focus is credited to, and the player's daily targets. Real-life
 * progress, never reset (ADR-0002). Pure.
 */
import type { Planet } from './hive';
import { habitById, type GameState, type Habit } from './state';

/** The planets open from the start, before any sanctum is conquered. */
const OPENING_PLANETS: readonly Planet[] = ['Sun', 'Moon'];

/**
 * The planets a habit can be attuned to: ☉ and ☽ from the start, then each
 * planet whose sanctum has been conquered, in the order unsealed.
 */
export function unsealedPlanets(state: Pick<GameState, 'unsealed'>): readonly Planet[] {
  return [...OPENING_PLANETS, ...state.unsealed.filter((p) => !OPENING_PLANETS.includes(p))];
}

const isUnsealed = (state: GameState, planet: Planet) => unsealedPlanets(state).includes(planet);

/** The id `createHabit` will give the next habit made. */
export const nextHabitId = (state: GameState): string => `h${state.habitCount + 1}`;

/** Whether `minutes` is a daily intention the player may set: whole minutes, 1 to a day's worth. */
export const isIntention = (minutes: number): boolean => Number.isInteger(minutes) && minutes >= 1 && minutes <= 24 * 60;

/** Makes a habit named `name` (trimmed) attuned to `planet`; refused for an empty name or a sealed planet. */
export function createHabit(state: GameState, name: string, planet: Planet): GameState {
  const trimmed = name.trim();
  if (!trimmed || !isUnsealed(state, planet)) return state;
  const habit: Habit = { id: nextHabitId(state), name: trimmed, planet, archived: false };
  return { ...state, habits: [...state.habits, habit], habitCount: state.habitCount + 1 };
}

/**
 * Renames a habit to `name` (trimmed). Its id, planet, intention and history
 * are untouched. Refused for an unknown habit, an empty name, or a name another
 * habit already has (trimmed, ignoring case).
 */
export function renameHabit(state: GameState, id: string, name: string): GameState {
  const trimmed = name.trim();
  if (!trimmed || !habitById(state, id)) return state;
  const taken = state.habits.some((h) => h.id !== id && h.name.trim().toLowerCase() === trimmed.toLowerCase());
  if (taken) return state;
  return { ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, name: trimmed } : h)) };
}

/**
 * Re-attunes a habit to `planet`. Earned planet time stays with the old planet;
 * only the link moves. Refused for an unknown habit or a sealed planet.
 */
export function reattune(state: GameState, id: string, planet: Planet): GameState {
  if (!isUnsealed(state, planet) || !habitById(state, id)) return state;
  return { ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, planet } : h)) };
}

/** Sets a habit's daily intention in minutes, or clears it with null. Planning only: the hive is untouched. */
export function setIntention(state: GameState, id: string, minutes: number | null): GameState {
  if (!habitById(state, id)) return state;
  const { [id]: _old, ...others } = state.intentions;
  if (minutes === null) return { ...state, intentions: others };
  if (!isIntention(minutes)) return state;
  return { ...state, intentions: { ...others, [id]: minutes } };
}

/**
 * Archives a habit: it leaves the plan sheet and the Almanac's rows, and a
 * plan naming it loses its habit. Its history, intention and planet time are
 * kept (ADR-0002). Refused for an unknown or already archived habit.
 */
export function archiveHabit(state: GameState, id: string): GameState {
  const habit = habitById(state, id);
  if (!habit || habit.archived) return state;
  const plan = state.plan.habit === id ? { ...state.plan, habit: null } : state.plan;
  return { ...state, plan, habits: state.habits.map((h) => (h.id === id ? { ...h, archived: true } : h)) };
}

/** Restores an archived habit as it was. Refused for an unknown habit or one not archived. */
export function restoreHabit(state: GameState, id: string): GameState {
  if (!habitById(state, id)?.archived) return state;
  return { ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, archived: false } : h)) };
}
