/**
 * The Plan (GLOSSARY.md): the planet, length and label the next focus session
 * uses, and the Plan draft the session planner chooses it from. One rule
 * settles a draft (`settlePlan`), so the planner, `setPlan`, `beginFocus` and
 * `permits` all decide alike. Pure.
 */
import type { Planet } from './planets';
import { TUNING } from './tuning';
import { createHabit, nameTaken, nextHabitId } from './habits';
import { habitsUnder } from './habit-lookups';
import { reportStart } from './report';
import { isSession, session, type GameState, type Length, type Plan } from './state';

/** A habit being made as Begin starts, under the planet chosen: its name as typed. */
export interface NewHabit {
  readonly name: string;
}

/** A plan as it is being chosen: it may name no planet yet, a habit not yet made and a length not yet readable. */
export interface PlanDraft {
  /** The planet the session is given to, or null while none is chosen. */
  readonly planet: Planet | null;
  /** The label: the id of a habit under the planet, null for none, or a habit being made. */
  readonly habit: string | null | NewHabit;
  /** Minutes, or untimed; a number that is not a focus length (NaN for unreadable text) is refused. */
  readonly length: Length;
}

/** A change to a Plan draft: the fields given replace the draft's; a field absent or undefined stays. */
export type PlanChange = { readonly [K in keyof PlanDraft]?: PlanDraft[K] | undefined };

/** Why Begin may not start a draft. */
export type PlanRefusal = 'planet' | 'nameEmpty' | 'nameTaken' | 'length' | 'habit';

/** A Plan draft as Begin would start it. */
export interface SettledPlan {
  readonly planet: Planet | null;
  /** The existing habit's id, null for none, or the habit to make, its name trimmed. */
  readonly habit: string | null | NewHabit;
  /** The length in minutes, null for untimed. */
  readonly minutes: number | null;
  /** Null when Begin is ready, else the first of `refusals`. */
  readonly refusal: PlanRefusal | null;
  /** Every reason Begin may not start it: the planet first, then the label, then the length. */
  readonly refusals: readonly PlanRefusal[];
}

/** Whether `minutes` is a focus length the player may choose: whole minutes within the tuned bounds (10 to 180). */
export const isFocusLength = (minutes: number): boolean =>
  Number.isInteger(minutes) && minutes >= TUNING.focusLengths.min && minutes <= TUNING.focusLengths.max;

/** Whether a draft's habit is one still being made. */
export const isNewHabit = (habit: PlanDraft['habit']): habit is NewHabit => typeof habit === 'object' && habit !== null;

/** Whether the habit with id `habit` may label a session given to `planet`: active, and under it. */
const labels = (state: GameState, planet: Planet | null, habit: string): boolean => planet !== null && habitsUnder(state, planet).some((h) => h.id === habit);

/** Every reason Begin may not start `draft`. */
function refusalsOf(state: GameState, { planet, habit, length }: PlanDraft): PlanRefusal[] {
  const refusals: PlanRefusal[] = [];
  if (planet === null) refusals.push('planet');
  if (isNewHabit(habit)) {
    if (!habit.name.trim()) refusals.push('nameEmpty');
    else if (nameTaken(state, habit.name)) refusals.push('nameTaken');
  } else if (habit !== null && !labels(state, planet, habit)) refusals.push('habit');
  if (length !== 'untimed' && !isFocusLength(length)) refusals.push('length');
  return refusals;
}

/** `draft` as Begin would start it: the planet, the label, the minutes, and why Begin may not start it, if it may not. */
export function settlePlan(state: GameState, draft: PlanDraft): SettledPlan {
  const { planet, habit, length } = draft;
  const refusals = refusalsOf(state, draft);
  return {
    planet,
    habit: isNewHabit(habit) ? { name: habit.name.trim() } : habit,
    minutes: length === 'untimed' ? null : length,
    refusal: refusals[0] ?? null,
    refusals,
  };
}

/** The label choosing `planet` starts from: the one its last session carried, while that habit is still under it, else none. */
export function lastLabel(state: GameState, planet: Planet): string | null {
  const last = state.history.filter(isSession).filter((e) => e.planet === planet).at(-1);
  return last && last.habit !== null && labels(state, planet, last.habit) ? last.habit : null;
}

/** The draft the session planner opens on: the plan's planet, none before one is chosen, its label while it may carry it, and its length, else the first preset. */
export function planDraft(state: GameState): PlanDraft {
  const { planet, habit, length } = state.plan;
  return { planet, habit: habit !== null && labels(state, planet, habit) ? habit : null, length: length ?? TUNING.focusLengths.presets[0]! };
}

/**
 * The plan after `change`, or null when `setPlan` refuses it: no field given,
 * a habit not under the planet, or a length given out of bounds. A planet
 * chosen with no label given drops a label that is not under it. A habit still
 * being made never reaches the plan: while it is named, the plan's stays.
 */
export function changedPlan(state: GameState, change: PlanChange): Plan | null {
  if (change.planet === undefined && change.habit === undefined && change.length === undefined) return null;
  const planet = change.planet === undefined ? state.plan.planet : change.planet;
  const { habit: was, length: ran } = state.plan;
  const kept = was !== null && labels(state, planet, was) ? was : null;
  const habit = change.habit === undefined || isNewHabit(change.habit) ? kept : change.habit;
  if (habit !== null && !labels(state, planet, habit)) return null;
  if (change.length === undefined) return { planet, habit, length: ran };
  return change.length === 'untimed' || isFocusLength(change.length) ? { planet, habit, length: change.length } : null;
}

/** Sets the plan as the session planner changes it; refused, leaving the state as it was, as `changedPlan` says. */
export function setPlan(state: GameState, change: PlanChange): GameState {
  const plan = changedPlan(state, change);
  return plan ? { ...state, plan } : state;
}

/** Whether focus may begin on `planet`, `habit` and `minutes` as `beginFocus` takes them: `settlePlan` refuses nothing. */
export const mayBegin = (state: GameState, planet: Planet, habit: PlanDraft['habit'], minutes: number | null): boolean =>
  settlePlan(state, { planet, habit, length: minutes ?? 'untimed' }).refusal === null;

/**
 * Begins a focus session given to `planet`, labelled `habit` (null for none,
 * or a new habit, which is made under the planet first), for `minutes` (null
 * for untimed) at `at`, and makes them the plan. When it may begin is
 * `permits`'s (tending, no report owed); refused, creating nothing, for any
 * `settlePlan` refusal. A banked breather stays banked; a report still shown
 * is cleared.
 */
export function beginFocus(state: GameState, planet: Planet, habit: PlanDraft['habit'], minutes: number | null, at: number): GameState {
  const settled = settlePlan(state, { planet, habit, length: minutes ?? 'untimed' });
  if (settled.refusal) return state;
  const made = isNewHabit(settled.habit) ? createHabit(state, settled.habit.name, planet) : state;
  const id = isNewHabit(settled.habit) ? nextHabitId(state) : settled.habit;
  const plan: Plan = { planet, habit: id, length: minutes ?? 'untimed' };
  return { ...made, session: session('focus', at, { planet, habit: id, minutes, from: reportStart(made) }), plan, report: null };
}
