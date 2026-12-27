/**
 * Habits, intentions and own lines (spec 10, part 1; ADR 0037): the optional
 * labels a session may carry under its planet, each planet's daily target,
 * and the player's own words for what it means. Real-life progress, never
 * reset (ADR 0002). None of it touches the hive or any credited time. Pure.
 */
import type { Planet } from './planets';
import { habitById, habitsUnder } from './habit-lookups';
import { isSession, type GameState, type Habit } from './state';

/** The id `createHabit` will give the next habit made. */
export const nextHabitId = (state: GameState): string => `h${state.habitCount + 1}`;

/** Whether `minutes` is a daily intention the player may set: whole minutes, 1 to a day's worth. */
export const isIntention = (minutes: number): boolean => Number.isInteger(minutes) && minutes >= 1 && minutes <= 24 * 60;

/** Whether `name` (trimmed) is taken by a habit other than `except`, on any planet, ignoring case. */
export const nameTaken = (state: Pick<GameState, 'habits'>, name: string, except?: string): boolean =>
  state.habits.some((h) => h.id !== except && h.name.trim().toLowerCase() === name.trim().toLowerCase());

/** Whether a habit named `name` may be made: a name, not taken. Any planet takes any number of them. */
export const mayCreate = (state: GameState, name: string): boolean => !!name.trim() && !nameTaken(state, name);

/** Makes a habit named `name` (trimmed) under `planet`. Refused for an empty name, or one another habit has (ignoring case). */
export function createHabit(state: GameState, name: string, planet: Planet): GameState {
  if (!mayCreate(state, name)) return state;
  const habit: Habit = { id: nextHabitId(state), name: name.trim(), planet, archived: false };
  return { ...state, habits: [...state.habits, habit], habitCount: state.habitCount + 1 };
}

/** Whether habit `id` may be renamed `name`: a known habit, and a name no other habit has. */
export const mayRename = (state: GameState, id: string, name: string): boolean => !!name.trim() && !!habitById(state, id) && !nameTaken(state, name, id);

/** `state` with habit `id` changed by `change`. */
const changed = (state: GameState, id: string, change: Partial<Habit>): GameState => ({ ...state, habits: state.habits.map((h) => (h.id === id ? { ...h, ...change } : h)) });

/**
 * Renames a habit to `name` (trimmed). Its id, planet and history are
 * untouched. Refused for an unknown habit, an empty name, or a name another
 * habit already has (trimmed, ignoring case).
 */
export const renameHabit = (state: GameState, id: string, name: string): GameState => (mayRename(state, id, name) ? changed(state, id, { name: name.trim() }) : state);

/** `state` with habit `id` no longer the plan's label: the plan keeps its planet and length. */
const unplanned = (state: GameState, id: string): GameState => (state.plan.habit === id ? { ...state, plan: { ...state.plan, habit: null } } : state);

/** Whether habit `id` may be moved to `planet`: an active habit, and a planet other than its own. */
export function mayMove(state: GameState, id: string, planet: Planet): boolean {
  const habit = habitById(state, id);
  return habit?.archived === false && habit.planet !== planet;
}

/**
 * Moves habit `id` to `planet`, at once. Sessions already focused, and one
 * running, stay on the planet they were given to, so no credited second moves
 * with it. A plan it labels keeps its planet and loses the label.
 */
export const moveHabit = (state: GameState, id: string, planet: Planet): GameState => (mayMove(state, id, planet) ? unplanned(changed(state, id, { planet }), id) : state);

/** Whether habit `id` may be archived: a known habit, not archived already. */
export const mayArchive = (state: GameState, id: string): boolean => habitById(state, id)?.archived === false;

/**
 * Archives a habit: it is offered no longer, and a plan it labels loses it.
 * The sessions it labels keep it (ADR 0002). Refused for an unknown or already
 * archived habit.
 */
export const archiveHabit = (state: GameState, id: string): GameState => (mayArchive(state, id) ? unplanned(changed(state, id, { archived: true }), id) : state);

/** Whether the archived habit `id` may be restored: it is archived. */
export const mayRestore = (state: GameState, id: string): boolean => habitById(state, id)?.archived === true;

/** Restores an archived habit as it was, on its own planet. */
export const restoreHabit = (state: GameState, id: string): GameState => (mayRestore(state, id) ? changed(state, id, { archived: false }) : state);

/** Whether a planet's intention may be set to `minutes`: an intention, or none. */
export const mayIntend = (minutes: number | null): boolean => minutes === null || isIntention(minutes);

/** Sets `planet`'s daily intention in minutes, or clears it with null. Planning only: the hive is untouched. */
export function setIntention(state: GameState, planet: Planet, minutes: number | null): GameState {
  if (!mayIntend(minutes)) return state;
  const { [planet]: _old, ...others } = state.intentions;
  return { ...state, intentions: minutes === null ? others : { ...others, [planet]: minutes } };
}

/** The most characters an own line holds. */
export const OWN_LINE_MOST = 120;

/** Whether `line` may be a planet's own line: within `OWN_LINE_MOST` characters, trimmed. An empty one clears it. */
export const mayOwn = (line: string): boolean => line.trim().length <= OWN_LINE_MOST;

/** Sets `planet`'s own line (trimmed), or clears it with an empty one. */
export function setOwnLine(state: GameState, planet: Planet, line: string): GameState {
  if (!mayOwn(line)) return state;
  const { [planet]: _old, ...others } = state.ownLines;
  const own = line.trim();
  return { ...state, ownLines: own === '' ? others : { ...others, [planet]: own } };
}

/**
 * Whether the history's entry at `entry` may be labelled `habit`, or have its
 * label cleared with null: a focus session's entry, and an active habit under
 * the planet it was given to.
 */
export function mayLabel(state: GameState, entry: number, habit: string | null): boolean {
  const e = state.history[entry];
  return e !== undefined && isSession(e) && e.habit !== habit && (habit === null || habitsUnder(state, e.planet).some((h) => h.id === habit));
}

/** Sets, changes or clears the label of the history's entry at `entry`, and of the report still showing that session. Its planet and time stay as they were. */
export function setLabel(state: GameState, entry: number, habit: string | null): GameState {
  if (!mayLabel(state, entry, habit)) return state;
  const history = state.history.map((e, i) => (i === entry && isSession(e) ? { ...e, habit } : e));
  const r = state.report;
  const shown = r?.kind === 'session' && state.honesty === null && entry === state.history.length - 1 && r.at === state.history[entry]!.at;
  return { ...state, history, report: shown ? { ...r, habit } : r };
}
