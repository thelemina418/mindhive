/**
 * The Plan (spec 13, 15; ADR 0011, 0012): the habit, Hour and length the next
 * focus session uses, and the Plan draft the Begin focus sheet chooses it
 * from. One rule settles a draft (`settlePlan`) and one changes it
 * (`changePlan`), so the sheet, `setPlan`, `beginFocus` and `permits` all
 * decide alike. Pure.
 */
import type { Planet } from './hive';
import { TUNING } from './catalogue';
import { isFocusLength } from './focus';
import { createHabit, mayCreate, nameTaken, nextHabitId, unsealedPlanets } from './habits';
import { activeHabit, activeHabits } from './habit-lookups';
import { session, type GameState, type Length, type Plan } from './state';

/** A habit being made as Begin starts: its name as typed, and its planet. */
export interface NewHabit {
  readonly name: string;
  readonly planet: Planet;
}

/**
 * A Plan draft (GLOSSARY.md): a plan as it is being chosen, which may name a
 * habit not yet made and a length not yet readable. Begin starts from it.
 */
export interface PlanDraft {
  /** An existing habit's id, null for no habit, or a habit being made. */
  readonly habit: string | null | NewHabit;
  /** The Hour chosen, or null while none is. */
  readonly hour: Planet | null;
  /** Minutes, or untimed; a number that is not a focus length (NaN for unreadable text) is refused. */
  readonly length: Length;
}

/** A change to a Plan draft: the fields given replace the draft's; a field absent or undefined stays. */
export type PlanChange = { readonly [K in keyof PlanDraft]?: PlanDraft[K] | undefined };

/** Why Begin may not start a draft. */
export type PlanRefusal = 'nameEmpty' | 'nameTaken' | 'length' | 'habit' | 'hour';

/** A Plan draft as Begin would start it. */
export interface SettledPlan {
  /** The existing habit's id, null for none, or the habit to make, its name trimmed. */
  readonly habit: string | null | NewHabit;
  /** The Hour the plan keeps: the one chosen, else the habit's planet if it may be an Hour; null for none. */
  readonly hour: Planet | null;
  /** The planet the session would level: `hour`, else ☽ (the first that may be an Hour) standing in for this session only. */
  readonly levels: Planet;
  /** The length in minutes, null for untimed. */
  readonly minutes: number | null;
  /** Null when Begin is ready, else the first of `refusals`. */
  readonly refusal: PlanRefusal | null;
  /** Every reason Begin may not start it: the new habit's name or the habit first, then the length, then the Hour. */
  readonly refusals: readonly PlanRefusal[];
}

/** Whether a draft's habit is one still being made. */
export const isNewHabit = (habit: PlanDraft['habit']): habit is NewHabit => typeof habit === 'object' && habit !== null;

/** The planets that may be a session's Hour (ADR 0012): the unsealed planets but ☉, in the order unsealed. */
export const hourPlanets = (state: Pick<GameState, 'unsealed'>): readonly Planet[] => unsealedPlanets(state).filter((p) => p !== 'Sun');

/** Whether `planet` may be a session's Hour: unsealed, and not ☉. */
const isHourPlanet = (state: Pick<GameState, 'unsealed'>, planet: Planet | null | undefined): planet is Planet =>
  planet != null && hourPlanets(state).includes(planet);

/** The planet of a draft's habit, existing (active) or being made; undefined for none. */
const habitPlanet = (state: GameState, habit: PlanDraft['habit']): Planet | undefined =>
  isNewHabit(habit) ? habit.planet : activeHabit(state, habit)?.planet;

/** Every reason Begin may not start `draft`. */
function refusalsOf(state: GameState, draft: PlanDraft): PlanRefusal[] {
  const { habit, hour, length } = draft;
  const refusals: PlanRefusal[] = [];
  if (isNewHabit(habit)) {
    if (!habit.name.trim()) refusals.push('nameEmpty');
    else if (nameTaken(state, habit.name)) refusals.push('nameTaken');
    // The name rules as `createHabit`'s; what is left is the planet's.
    else if (!mayCreate(state, habit.name, habit.planet)) refusals.push('habit');
  } else if (habit !== null && !activeHabit(state, habit)) refusals.push('habit');
  if (length !== 'untimed' && !isFocusLength(length)) refusals.push('length');
  if (hour !== null && !isHourPlanet(state, hour)) refusals.push('hour');
  return refusals;
}

/**
 * `draft` as Begin would start it (spec 15): the habit, the Hour the plan
 * keeps (one chosen stays; else the habit's planet, never ☉), the planet the
 * session levels (that Hour, else ☽ standing in, which is never a choice),
 * the minutes, and why Begin may not start it, if it may not.
 */
export function settlePlan(state: GameState, draft: PlanDraft): SettledPlan {
  const { habit, length } = draft;
  const refusals = refusalsOf(state, draft);
  const planet = habitPlanet(state, habit);
  const hour = isHourPlanet(state, draft.hour) ? draft.hour : isHourPlanet(state, planet) ? planet : null;
  return {
    habit: isNewHabit(habit) ? { name: habit.name.trim(), planet: habit.planet } : habit,
    hour,
    levels: hour ?? hourPlanets(state)[0]!,
    minutes: length === 'untimed' ? null : length,
    refusal: refusals[0] ?? null,
    refusals,
  };
}

/**
 * `draft` after `change` (spec 15). Choosing an existing habit while no Hour
 * is chosen sets the Hour to its planet, if that may be an Hour; after that
 * only choosing an Hour changes it. A habit being made only stands in.
 */
export function changePlan(state: GameState, draft: PlanDraft, change: PlanChange): PlanDraft {
  const next: PlanDraft = {
    habit: change.habit === undefined ? draft.habit : change.habit,
    hour: change.hour === undefined ? draft.hour : change.hour,
    length: change.length === undefined ? draft.length : change.length,
  };
  if (change.hour !== undefined || change.habit === undefined || isNewHabit(next.habit) || draft.hour !== null) return next;
  const planet = habitPlanet(state, next.habit);
  return { ...next, hour: isHourPlanet(state, planet) ? planet : null };
}

/** The plan's Hour, if it may be one; else none. */
const plannedHour = (state: GameState): Planet | null => (isHourPlanet(state, state.plan.hour) ? state.plan.hour : null);

/**
 * The draft the Begin focus sheet opens on: the plan's habit if active; no
 * habit if the plan chose none; else the first active habit, else none. The
 * plan's Hour, and its length, else the first preset.
 */
export function planDraft(state: GameState): PlanDraft {
  const { plan } = state;
  const choseNone = plan.habit === null && plan.length !== null;
  const habit = (activeHabit(state, plan.habit) ?? (choseNone ? undefined : activeHabits(state)[0]))?.id ?? null;
  return { habit, hour: plannedHour(state), length: plan.length ?? TUNING.focusLengths.presets[0]! };
}

/**
 * The plan after `change`, or null when `setPlan` refuses it: no field given,
 * a habit not active, an Hour that may not be one, or a length given out of
 * bounds. A habit still being made never reaches the plan: while it is
 * named, the plan's habit and Hour stay as they were.
 */
export function changedPlan(state: GameState, change: PlanChange): Plan | null {
  if (change.habit === undefined && change.hour === undefined && change.length === undefined) return null;
  // An unset length reads as none, and is refused only when given.
  const draft = changePlan(state, { ...state.plan, length: state.plan.length ?? NaN }, change);
  const { habit } = draft;
  const making = isNewHabit(habit);
  const refused = (r: PlanRefusal) => r === 'hour' || (r === 'length' && change.length !== undefined) || (r === 'habit' && !making);
  if (refusalsOf(state, draft).some(refused)) return null;
  const length = change.length === undefined ? state.plan.length : draft.length;
  return making ? { ...state.plan, length } : { habit, hour: draft.hour, length };
}

/**
 * Sets the plan as the Begin focus sheet changes it (spec 13, 15):
 * `changePlan`, keeping only what the plan may hold (`changedPlan`). When
 * it may change is `permits`'s (tending, like the sheet); refused, leaving
 * the state as it was, as `changedPlan` says.
 */
export function setPlan(state: GameState, change: PlanChange): GameState {
  const plan = changedPlan(state, change);
  return plan ? { ...state, plan } : state;
}

/**
 * The draft a `beginFocus` of `habit`, `minutes` (null for untimed) and
 * `hour` asks for: `hour` absent takes the plan's; null asks for none.
 */
const beginDraft = (state: GameState, habit: PlanDraft['habit'], minutes: number | null, hour: Planet | null | undefined): PlanDraft => ({
  habit,
  hour: hour === undefined ? plannedHour(state) : hour,
  length: minutes ?? 'untimed',
});

/** Whether focus may begin on `habit`, `minutes` and `hour` as `beginFocus` takes them: `settlePlan` refuses nothing. */
export const mayBegin = (state: GameState, habit: PlanDraft['habit'], minutes: number | null, hour: Planet | null | undefined): boolean =>
  settlePlan(state, beginDraft(state, habit, minutes, hour)).refusal === null;

/**
 * Begins a focus session on `habit` (null for none, or a new habit, which is
 * made first) for `minutes` (null for untimed) at `at`, and makes them the
 * plan. Its Hour is as `settlePlan` says, from `hour`, or the plan's when not
 * given; `hour` null begins with none, so only ☉ levels (the pace's plain
 * player, ADR 0012). When it may begin is `permits`'s (tending, outside the
 * bivouac, no report owed); refused, creating nothing, for any `settlePlan`
 * refusal. A banked breather stays banked; a report still shown is cleared.
 */
export function beginFocus(state: GameState, habit: PlanDraft['habit'], minutes: number | null, at: number, hour?: Planet | null): GameState {
  const settled = settlePlan(state, beginDraft(state, habit, minutes, hour));
  if (settled.refusal) return state;
  const made = isNewHabit(settled.habit) ? createHabit(state, settled.habit.name, settled.habit.planet) : state;
  const id = isNewHabit(settled.habit) ? nextHabitId(state) : settled.habit;
  const levels = hour === null ? null : settled.levels;
  // ☽ standing in for no Hour chosen is not a choice: the plan keeps none.
  const plan = { habit: id, hour: hour === null ? state.plan.hour : settled.hour, length: minutes ?? 'untimed' } as const;
  return { ...made, session: session('focus', at, id, minutes, levels), plan, report: null };
}

/**
 * The planet being levelled now, beside ☉ (spec 15): the session's Hour in
 * focus (null for one saved before the Hour with no habit); otherwise the
 * plan's as Begin would level it, which in a breather is the session that
 * banked it.
 */
export const hourPlanet = (state: GameState): Planet | null =>
  state.session.mode === 'focus' ? state.session.hour : settlePlan(state, beginDraft(state, state.plan.habit, null, undefined)).levels;
