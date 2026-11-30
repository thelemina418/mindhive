import type { Signal } from '@preact/signals';
import {
  habitById,
  isFocusLength,
  nextHabitId,
  PLANET_SYMBOL,
  unsealedPlanets,
  type Action,
  type GameState,
  type Planet,
  TUNING,
} from '../engine/engine';

const LENGTHS = TUNING.focusLengths;

/** What the player has chosen so far in the Begin focus dialog: UI state, never saved. */
export interface BeginDraft {
  /** The chosen habit's id, or null when none is chosen. */
  readonly habit: string | null;
  /** A habit being made inline with `+ New habit`, which Begin creates first; else null. */
  readonly creating: { readonly name: string; readonly planet: Planet } | null;
  /** The chosen preset length in minutes, used while `custom` is null. */
  readonly minutes: number;
  /** The custom length as typed, or null while a preset is chosen. */
  readonly custom: string | null;
}

/** The length the draft would begin with, in minutes (NaN for unreadable custom text). */
const lengthOf = (d: BeginDraft): number => (d.custom === null ? d.minutes : d.custom.trim() ? Number(d.custom) : NaN);

/** A new habit's starting choice: no name yet, attuned to the first unsealed planet. */
const newHabit = (state: GameState) => ({ name: '', planet: unsealedPlanets(state)[0]! });

/**
 * The draft the dialog opens with: the last-used habit, else the first, for 25
 * minutes. With no habits yet, it opens on a new one.
 */
export function openDraft(state: GameState): BeginDraft {
  const last = habitById(state, state.lastHabit);
  const habit = (last ?? state.habits[0])?.id ?? null;
  return { habit, creating: habit === null ? newHabit(state) : null, minutes: LENGTHS.presets[0]!, custom: null };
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
  if (!d) return null;
  const set = (change: Partial<BeginDraft>) => (draft.value = { ...d, ...change });

  const minutes = lengthOf(d);
  const creating = d.creating;
  const ready = (creating ? creating.name.trim() !== '' : d.habit !== null) && isFocusLength(minutes);
  /** Creates the new habit if there is one, then begins focus on the habit, all stamped with the time. */
  const begin = () => {
    if (!ready) return;
    const at = now();
    let habit = d.habit;
    if (creating) {
      // The id createHabit will give it, read before it is made.
      habit = nextHabitId(state);
      dispatch({ type: 'createHabit', name: creating.name.trim(), planet: creating.planet, at });
    }
    if (habit === null) return;
    dispatch({ type: 'beginFocus', habit, minutes, at });
    draft.value = null;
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
              {state.habits.map((h) => (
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
          {/* One segmented row: the presets and custom, of equal width. */}
          <div class="segments" role="group" aria-labelledby="begin-length">
            {LENGTHS.presets.map((m) => (
              <button key={m} type="button" aria-pressed={d.custom === null && d.minutes === m} onClick={() => set({ minutes: m, custom: null })}>
                {String(m)}
              </button>
            ))}
            <button type="button" aria-pressed={d.custom !== null} onClick={() => set({ custom: d.custom ?? '' })}>
              custom
            </button>
          </div>
          {d.custom !== null && (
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
      <div class="begin-actions">
        <button type="button" class="quiet" onClick={() => (draft.value = null)}>
          Cancel
        </button>
        <button type="button" class="primary" disabled={!ready} onClick={begin}>
          Begin
        </button>
      </div>
    </section>
  );
}
