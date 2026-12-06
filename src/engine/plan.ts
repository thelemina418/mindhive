/**
 * The Plan (GLOSSARY.md): the habit and length the next focus session uses,
 * and the Plan draft the Begin focus sheet chooses it from. One rule settles
 * a draft (`settlePlan`), so the sheet, `setPlan`, `beginFocus` and `permits`
 * all decide alike. Pure.
 */
import type { Planet } from './planets';
import { TUNING } from './tuning';
import { createHabit, mayCreate, nameTaken, nextHabitId } from './habits';
import { activeHabit, activeHabits } from './habit-lookups';
import { reportStart } from './report';
import { session, type GameState, type Length, type Plan } from './state';

/** A habit being made as Begin starts: its name as typed, and its planet. */
export interface NewHabit {
  readonly name: string;
  readonly planet: Planet;
}

/** A plan as it is being chosen: it may name a habit not yet made and a length not yet readable. */
export interface PlanDraft {
  /** An existing habit's id, null for no habit, or a habit being made. */
  readonly habit: string | null | NewHabit;
  /** Minutes, or untimed; a number that is not a focus length (NaN for unreadable text) is refused. */
  readonly length: Length;
}

/** A change to a Plan draft: the fields given replace the draft's; a field absent or undefined stays. */
export type PlanChange = { readonly [K in keyof PlanDraft]?: PlanDraft[K] | undefined };

/** Why Begin may not start a draft. */
export type PlanRefusal = 'nameEmpty' | 'nameTaken' | 'length' | 'habit';

/** A Plan draft as Begin would start it. */
export interface SettledPlan {
  /** The existing habit's id, null for none, or the habit to make, its name trimmed. */
  readonly habit: string | null | NewHabit;
  /** The length in minutes, null for untimed. */
  readonly minutes: number | null;
  /** Null when Begin is ready, else the first of `refusals`. */
  readonly refusal: PlanRefusal | null;
  /** Every reason Begin may not start it: the new habit's name or the habit first, then the length. */
  readonly refusals: readonly PlanRefusal[];
}

/** Whether `minutes` is a focus length the player may choose: whole minutes within the tuned bounds (10 to 180). */
export const isFocusLength = (minutes: number): boolean =>
  Number.isInteger(minutes) && minutes >= TUNING.focusLengths.min && minutes <= TUNING.focusLengths.max;

/** Whether a draft's habit is one still being made. */
export const isNewHabit = (habit: PlanDraft['habit']): habit is NewHabit => typeof habit === 'object' && habit !== null;

/** Every reason Begin may not start `draft`. */
function refusalsOf(state: GameState, draft: PlanDraft): PlanRefusal[] {
  const { habit, length } = draft;
  const refusals: PlanRefusal[] = [];
  if (isNewHabit(habit)) {
    if (!habit.name.trim()) refusals.push('nameEmpty');
    else if (nameTaken(state, habit.name)) refusals.push('nameTaken');
    // The name rules as `createHabit`'s; what is left is the planet's.
    else if (!mayCreate(state, habit.name, habit.planet)) refusals.push('habit');
  } else if (habit !== null && !activeHabit(state, habit)) refusals.push('habit');
  if (length !== 'untimed' && !isFocusLength(length)) refusals.push('length');
  return refusals;
}

/** `draft` as Begin would start it: the habit, the minutes, and why Begin may not start it, if it may not. */
export function settlePlan(state: GameState, draft: PlanDraft): SettledPlan {
  const { habit, length } = draft;
  const refusals = refusalsOf(state, draft);
  return {
    habit: isNewHabit(habit) ? { name: habit.name.trim(), planet: habit.planet } : habit,
    minutes: length === 'untimed' ? null : length,
    refusal: refusals[0] ?? null,
    refusals,
  };
}

/**
 * The draft the Begin focus sheet opens on: the plan's habit if active; no
 * habit if the plan chose none; else the first active habit, else none. The
 * plan's length, else the first preset.
 */
export function planDraft(state: GameState): PlanDraft {
  const { plan } = state;
  const choseNone = plan.habit === null && plan.length !== null;
  const habit = (activeHabit(state, plan.habit) ?? (choseNone ? undefined : activeHabits(state)[0]))?.id ?? null;
  return { habit, length: plan.length ?? TUNING.focusLengths.presets[0]! };
}

/**
 * The plan after `change`, or null when `setPlan` refuses it: no field given,
 * a habit not active, or a length given out of bounds. A habit still being
 * made never reaches the plan: while it is named, the plan's habit stays.
 */
export function changedPlan(state: GameState, change: PlanChange): Plan | null {
  if (change.habit === undefined && change.length === undefined) return null;
  const draft: PlanDraft = {
    habit: change.habit === undefined ? state.plan.habit : change.habit,
    // An unset length reads as none, and is refused only when given.
    length: change.length === undefined ? (state.plan.length ?? NaN) : change.length,
  };
  const making = isNewHabit(draft.habit);
  const refused = (r: string) => (r === 'length' && change.length !== undefined) || (r === 'habit' && !making);
  if (refusalsOf(state, draft).some(refused)) return null;
  const length = change.length === undefined ? state.plan.length : draft.length;
  return making ? { ...state.plan, length } : { habit: draft.habit as string | null, length };
}

/** Sets the plan as the Begin focus sheet changes it; refused, leaving the state as it was, as `changedPlan` says. */
export function setPlan(state: GameState, change: PlanChange): GameState {
  const plan = changedPlan(state, change);
  return plan ? { ...state, plan } : state;
}

/** Whether focus may begin on `habit` and `minutes` as `beginFocus` takes them: `settlePlan` refuses nothing. */
export const mayBegin = (state: GameState, habit: PlanDraft['habit'], minutes: number | null): boolean =>
  settlePlan(state, { habit, length: minutes ?? 'untimed' }).refusal === null;

/**
 * Begins a focus session on `habit` (null for none, or a new habit, which is
 * made first) for `minutes` (null for untimed) at `at`, and makes them the
 * plan. When it may begin is `permits`'s (tending, no report owed); refused,
 * creating nothing, for any `settlePlan` refusal. A banked breather stays
 * banked; a report still shown is cleared.
 */
export function beginFocus(state: GameState, habit: PlanDraft['habit'], minutes: number | null, at: number): GameState {
  const settled = settlePlan(state, { habit, length: minutes ?? 'untimed' });
  if (settled.refusal) return state;
  const made = isNewHabit(settled.habit) ? createHabit(state, settled.habit.name, settled.habit.planet) : state;
  const id = isNewHabit(settled.habit) ? nextHabitId(state) : settled.habit;
  const plan: Plan = { habit: id, length: minutes ?? 'untimed' };
  return { ...made, session: session('focus', at, id, minutes, reportStart(made)), plan, report: null };
}
