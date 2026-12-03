/**
 * The lookups every engine module shares to find a habit in the state.
 * Imports no other engine logic, like `state.ts`.
 */
import type { Planet } from './hive';
import type { GameState, Habit } from './state';

/** The habit with id `id`, or undefined for none (null included). */
export const habitById = (state: Pick<GameState, 'habits'>, id: string | null): Habit | undefined =>
  id === null ? undefined : state.habits.find((h) => h.id === id);

/** The habit with id `id` if it is not archived: one a session may be planned or begun on. */
export const activeHabit = (state: Pick<GameState, 'habits'>, id: string | null): Habit | undefined => {
  const habit = habitById(state, id);
  return habit?.archived ? undefined : habit;
};

/** The habits not archived, in the order made. */
export const activeHabits = (state: Pick<GameState, 'habits'>): readonly Habit[] => state.habits.filter((h) => !h.archived);

/** The planet the current session's habit is attuned to, or null without one. */
export const sessionHabitPlanet = (state: Pick<GameState, 'habits' | 'session'>): Planet | null =>
  habitById(state, state.session.habit)?.planet ?? null;

/**
 * The habit whose planet's Dignity is being built (spec 15): the session's in
 * focus; otherwise the plan's, which in a breather is the session that banked
 * it (every begin sets the plan, and the plan cannot change outside tending).
 * None with no habit.
 */
export const practiceHabit = (state: Pick<GameState, 'habits' | 'session' | 'plan'>): Habit | undefined =>
  state.session.mode === 'focus' ? habitById(state, state.session.habit) : activeHabit(state, state.plan.habit);
