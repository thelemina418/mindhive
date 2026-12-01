import type { Signal } from '@preact/signals';
import { BreatherNote } from './BreatherNote';
import {
  activeHabit,
  activeHabits,
  isFocusLength,
  nextHabitId,
  PLANET_SYMBOL,
  unsealedPlanets,
  type Action,
  type GameState,
  type Planet,
  TUNING,
  plannedBreather,
} from '../engine/engine';

const LENGTHS = TUNING.focusLengths;

/** What the player has chosen so far in the Begin focus dialog: UI state, never saved. */
export interface BeginDraft {
  /** The chosen habit's id, or null when none is chosen. */
  readonly habit: string | null;
  /** A habit being made inline with `+ New habit`, which Begin creates first; else null. */
  readonly creating: { readonly name: string; readonly planet: Planet } | null;
  /** The chosen preset length in minutes, used while `custom` is null and `untimed` false. */
  readonly minutes: number;
  /** The custom length as typed, or null while a preset or untimed is chosen. */
  readonly custom: string | null;
  /** Whether untimed is chosen: the session counts up instead of down. */
  readonly untimed: boolean;
  /** Set once the sheet is dismissed (an outside click or Esc): the draft is kept for its next opening. */
  readonly closed?: boolean;
}

/** Whether the sheet is open on `draft`: there is one, and it has not been dismissed. */
export const isOpen = (draft: BeginDraft | null): draft is BeginDraft => draft !== null && !draft.closed;

/** The draft the sheet opens on: the one kept from a dismissal, else a fresh one from the plan. */
export const reopenDraft = (state: GameState, kept: BeginDraft | null): BeginDraft => (kept?.closed ? { ...kept, closed: false } : openDraft(state));

/**
 * Listens on `doc` for the sheet's dismissal: a press outside the sheet and
 * the Begin focus pair that opens it, or Esc, closes it and keeps its draft.
 * Returns a function that stops listening.
 */
export function listenForSheetDismissal(doc: Document, draft: Signal<BeginDraft | null>): () => void {
  const close = () => {
    if (isOpen(draft.value)) draft.value = { ...draft.value, closed: true };
  };
  const onPress = (e: Event) => {
    const target = e.target as Element | null;
    if (!target?.closest?.('.sheet, .session-bar .begin')) close();
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') close();
  };
  doc.addEventListener('pointerdown', onPress);
  doc.addEventListener('keydown', onKey);
  return () => {
    doc.removeEventListener('pointerdown', onPress);
    doc.removeEventListener('keydown', onKey);
  };
}

/** The length the draft would begin with, in minutes: null for untimed, NaN for unreadable custom text. */
const lengthOf = (d: BeginDraft): number | null =>
  d.untimed ? null : d.custom === null ? d.minutes : d.custom.trim() ? Number(d.custom) : NaN;

/** Whether the draft has both a habit (or a named new one) and a length it may begin with. */
const isReady = (d: BeginDraft): boolean => {
  const minutes = lengthOf(d);
  return (d.creating ? d.creating.name.trim() !== '' : d.habit !== null) && (minutes === null || isFocusLength(minutes));
};

/**
 * Begins focus from the draft, all stamped with `at`: creates the new habit
 * if there is one, then begins on the habit for the chosen length. Returns
 * whether it began; a draft missing either field sends nothing.
 */
export function beginFromDraft(state: GameState, d: BeginDraft, dispatch: (action: Action) => void, at: number): boolean {
  if (!isReady(d)) return false;
  let habit = d.habit;
  if (d.creating) {
    // The id createHabit will give it, read before it is made.
    habit = nextHabitId(state);
    dispatch({ type: 'createHabit', name: d.creating.name.trim(), planet: d.creating.planet, at });
  }
  if (habit === null) return false;
  dispatch({ type: 'beginFocus', habit, minutes: lengthOf(d), at });
  return true;
}

/**
 * Writes the draft to the plan with `setPlan`: the fields it holds that Begin
 * could use, the chosen habit (not one still being made) and a readable length.
 * Sends nothing when neither reads.
 */
function writePlan(state: GameState, d: BeginDraft, dispatch: (action: Action) => void, at: number): void {
  const minutes = lengthOf(d);
  const habit = !d.creating && activeHabit(state, d.habit) ? d.habit! : undefined;
  const length = minutes === null ? 'untimed' : isFocusLength(minutes) ? minutes : undefined;
  if (habit === undefined && length === undefined) return;
  dispatch({ type: 'setPlan', ...(habit !== undefined && { habit }), ...(length !== undefined && { length }), at });
}

/** A new habit's starting choice: no name yet, attuned to the first unsealed planet. */
const newHabit = (state: GameState) => ({ name: '', planet: unsealedPlanets(state)[0]! });

/**
 * The draft the dialog opens with: the plan's habit, else the first, and the
 * plan's length, else 25 minutes. Archived habits are left out; with none
 * other, it opens on a new one.
 */
export function openDraft(state: GameState): BeginDraft {
  const planned = activeHabit(state, state.plan.habit);
  const habit = (planned ?? activeHabits(state)[0])?.id ?? null;
  const length = state.plan.length;
  const preset = typeof length === 'number' && LENGTHS.presets.includes(length);
  return {
    habit,
    creating: habit === null ? newHabit(state) : null,
    minutes: preset ? length : LENGTHS.presets[0]!,
    custom: typeof length === 'number' && !preset ? String(length) : null,
    untimed: length === 'untimed',
  };
}

export interface BeginFocusDialogProps {
  state: GameState;
  draft: Signal<BeginDraft | null>;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** The value of the form control an input event came from. */
const valueOf = (e: Event): string => (e.currentTarget as HTMLInputElement).value;

/** The Begin focus dialog: a habit (or a new one) and a length, then Begin. */
export function BeginFocusDialog({ state, draft, dispatch, now }: BeginFocusDialogProps) {
  const d = draft.value;
  if (!isOpen(d)) return null;
  // Each change is kept in the draft and written to the plan (spec 13), so the bar's habit label follows at once.
  const set = (change: Partial<BeginDraft>) => {
    const next = { ...d, ...change };
    draft.value = next;
    writePlan(state, next, dispatch, now());
  };

  const creating = d.creating;
  const ready = isReady(d);
  const length = lengthOf(d);
  const begin = () => {
    if (beginFromDraft(state, d, dispatch, now())) draft.value = null;
  };

  return (
    <section class="begin-focus" role="dialog" aria-label="Begin focus">
      {/* A form on a grid: the labels in one column, their controls aligned in the next. */}
      <div class="field">
        <label class="label" for="begin-habit">
          Habit
        </label>
        {creating ? (
          <div class="control new-habit">
            <input
              id="begin-habit"
              name="name"
              type="text"
              placeholder="Name"
              value={creating.name}
              onInput={(e) => set({ creating: { ...creating, name: valueOf(e) } })}
            />
            <select
              name="planet"
              aria-label="Planet"
              value={creating.planet}
              onInput={(e) => set({ creating: { ...creating, planet: valueOf(e) as Planet } })}
            >
              {unsealedPlanets(state).map((p) => (
                <option key={p} value={p} selected={p === creating.planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
              ))}
            </select>
          </div>
        ) : (
          <div class="control habit">
            <select id="begin-habit" name="habit" value={d.habit ?? ''} onInput={(e) => set({ habit: valueOf(e) })}>
              {activeHabits(state).map((h) => (
                <option key={h.id} value={h.id} selected={h.id === d.habit}>{`${h.name} · ${PLANET_SYMBOL[h.planet]}`}</option>
              ))}
            </select>
            <button type="button" class="quiet" onClick={() => set({ creating: newHabit(state) })}>
              + New habit
            </button>
          </div>
        )}
      </div>
      <div class="field">
        <span class="label" id="begin-length">
          Length
        </span>
        <div class="control lengths">
          {/* One segmented row: the presets, custom and untimed, of equal width. */}
          <div class="segments" role="group" aria-labelledby="begin-length">
            {LENGTHS.presets.map((m) => (
              <button
                key={m}
                type="button"
                aria-pressed={!d.untimed && d.custom === null && d.minutes === m}
                onClick={() => set({ minutes: m, custom: null, untimed: false })}
              >
                {String(m)}
              </button>
            ))}
            <button type="button" aria-pressed={!d.untimed && d.custom !== null} onClick={() => set({ custom: d.custom ?? '', untimed: false })}>
              custom
            </button>
            <button type="button" aria-pressed={d.untimed} onClick={() => set({ untimed: true })}>
              untimed
            </button>
          </div>
          {!d.untimed && d.custom !== null && (
            <span class="custom">
              <input
                name="minutes"
                type="number"
                inputMode="numeric"
                min={LENGTHS.min}
                max={LENGTHS.max}
                step={1}
                value={d.custom}
                aria-label="Minutes"
                onInput={(e) => set({ custom: valueOf(e) })}
              />
              <span aria-hidden="true">min</span>
            </span>
          )}
        </div>
      </div>
      {/* What breather the plan banks, once its length reads. */}
      {(length === null || isFocusLength(length)) && <BreatherNote breather={plannedBreather(length)} />}
      <div class="begin-actions">
        {/* The plan is already saved; Close keeps the draft too, for the sheet's next opening. */}
        <button type="button" class="quiet" onClick={() => (draft.value = { ...d, closed: true })}>
          Close
        </button>
        <button type="button" class="primary" disabled={!ready} onClick={begin}>
          Begin
        </button>
      </div>
    </section>
  );
}
