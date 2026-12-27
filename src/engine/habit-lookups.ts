/**
 * The lookups every engine module shares to find a habit in the state.
 * Imports no other engine logic, like `state.ts`.
 */
import type { Planet } from './planets';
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

/** The active habits under `planet`, in the order made: the labels a session given to it may carry. */
export const habitsUnder = (state: Pick<GameState, 'habits'>, planet: Planet): readonly Habit[] => activeHabits(state).filter((h) => h.planet === planet);
