import type { Signal } from '@preact/signals';
import { BreatherNote } from './BreatherNote';
import { multiplierReadout } from './format';
import {
  activeHabit,
  activeHabits,
  attunablePlanets,
  habitById,
  hourPlanets,
  isFocusLength,
  levelProgress,
  planetDignity,
  settledHour,
  nameTaken,
  nextHabitId,
  PLANET_SYMBOL,
  type Action,
  type GameState,
  type Planet,
  TUNING,
  plannedBreather,
} from '../engine/engine';

const LENGTHS = TUNING.focusLengths;

/** What the player has chosen so far in the Begin focus dialog: UI state, never saved. */
export interface BeginDraft {
  /** The chosen habit's id, or null for no habit: the session builds no Dignity. */
  readonly habit: string | null;
  /**
   * The Hour chosen so far (spec 15), the planet the session levels beside ☉;
   * null while none is, when the habit's planet stands in (`draftHour`).
   */
  readonly hour: Planet | null;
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

/** Whether the new habit being made has a name another habit already has. */
const takenName = (state: GameState, d: BeginDraft): boolean => !!d.creating && nameTaken(state, d.creating.name);

/** Whether the draft has a length it may begin with, and a free name for a new habit being made. */
const isReady = (state: GameState, d: BeginDraft): boolean => {
  const minutes = lengthOf(d);
  return (d.creating ? d.creating.name.trim() !== '' && !takenName(state, d) : true) && (minutes === null || isFocusLength(minutes));
};

/**
 * Begins focus from the draft, all stamped with `at`: creates the new habit
 * if there is one, then begins on the habit for the chosen length. Returns
 * whether it began; a draft missing either field, or naming a new habit as
 * another is named, sends nothing.
 */
export function beginFromDraft(state: GameState, d: BeginDraft, dispatch: (action: Action) => void, at: number): boolean {
  if (!isReady(state, d)) return false;
  let habit = d.habit;
  if (d.creating) {
    // The id createHabit will give it, read before it is made.
    habit = nextHabitId(state);
    dispatch({ type: 'createHabit', name: d.creating.name.trim(), planet: d.creating.planet, at });
  }
  // With no Hour chosen and no habit, the engine begins on ☽ for this session only.
  const hour = settledHour(state, d.hour, draftPlanet(state, d));
  dispatch({ type: 'beginFocus', habit, minutes: lengthOf(d), ...(hour === null ? {} : { hour }), at });
  return true;
}

/**
 * Writes the draft to the plan with `setPlan`: the fields it holds that Begin
 * could use, the chosen habit (not one still being made), the Hour and a
 * readable length.
 */
function writePlan(state: GameState, d: BeginDraft, dispatch: (action: Action) => void, at: number): void {
  const minutes = lengthOf(d);
  const habit = d.creating ? undefined : d.habit === null ? null : activeHabit(state, d.habit)?.id;
  const length = minutes === null ? 'untimed' : isFocusLength(minutes) ? minutes : undefined;
  // setPlan leaves a field given as undefined as it was.
  // The Hour a habit still being made brought waits for it, as the habit does.
  dispatch({ type: 'setPlan', habit, length, hour: d.creating ? undefined : (d.hour ?? undefined), at });
}

/** The planet of the draft's habit, the chosen one or one being made; undefined for none. */
const draftPlanet = (state: GameState, d: BeginDraft): Planet | undefined => (d.creating ? d.creating.planet : habitById(state, d.habit)?.planet);

/** The Hour the draft would begin on: the one chosen (`settledHour`), else ☽, the first that may be one. */
export const draftHour = (state: GameState, d: BeginDraft): Planet => settledHour(state, d.hour, draftPlanet(state, d)) ?? (hourPlanets(state)[0] as Planet);

/**
 * The draft after `change` (spec 15): choosing an existing habit while no
 * Hour is chosen sets it to that habit's planet, as `setPlan` does; after
 * that only choosing an Hour changes it. A habit being made only stands in.
 */
function withHour(state: GameState, d: BeginDraft, change: Partial<BeginDraft>): BeginDraft {
  const next = { ...d, ...change };
  if (change.hour !== undefined || next.creating || change.habit === undefined) return next;
  return { ...next, hour: settledHour(state, d.hour, habitById(state, next.habit)?.planet) };
}

/**
 * What the session would do, as the sheet reads it (spec 15): the habit's
 * planet and its Dignity, then the Hour and its level progress:
 * `Running · ♂ Dignity ×1.12 · Hour ♃ (3 → 4 in 1.6 h)`.
 */
export function hourReadout(state: GameState, d: BeginDraft): string {
  const named = d.creating ? { name: d.creating.name.trim() || 'New habit', planet: d.creating.planet } : habitById(state, d.habit);
  const dignity = named && planetDignity(state, named.planet);
  const practice = named && dignity ? `${named.name} · ${PLANET_SYMBOL[named.planet]} Dignity ${dignity.hours > 0 ? multiplierReadout(dignity.factor) : 'none'}` : 'No habit';
  const hour = draftHour(state, d);
  const p = levelProgress(state, hour);
  const left = Math.max(0, p.next - p.hours);
  return `${practice} · Hour ${PLANET_SYMBOL[hour]} (${p.level} → ${p.level + 1} in ${(Math.ceil(left * 10 - 1e-9) / 10).toFixed(1)} h)`;
}

/** The readout line, its Hour's progress `(3 → 4 in 1.6 h)` kept whole when the line wraps. */
function HourReadout({ line }: { line: string }) {
  const at = line.lastIndexOf(' (');
  if (at < 0) return <p class="hour-readout">{line}</p>;
  return (
    <p class="hour-readout">
      {line.slice(0, at + 1)}
      <span class="whole">{line.slice(at + 1)}</span>
    </p>
  );
}

/** A new habit's starting choice: no name yet, attuned to the first planet that may take one. */
const newHabit = (state: GameState) => ({ name: '', planet: attunablePlanets(state)[0]! });

/**
 * The draft the dialog opens with: the plan's habit, or no habit when the
 * plan chose none, else the first habit, else no habit; and the plan's
 * length, else 25 minutes. Archived habits are left out.
 */
export function openDraft(state: GameState): BeginDraft {
  const planned = activeHabit(state, state.plan.habit);
  const choseNone = state.plan.habit === null && state.plan.length !== null;
  const habit = (planned ?? (choseNone ? undefined : activeHabits(state)[0]))?.id ?? null;
  const length = state.plan.length;
  const preset = typeof length === 'number' && LENGTHS.presets.includes(length);
  return {
    habit,
    hour: settledHour(state, state.plan.hour, undefined),
    creating: null,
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

/** The Begin focus dialog: a habit (a new one, or none), the Hour and a length, then Begin. */
export function BeginFocusDialog({ state, draft, dispatch, now }: BeginFocusDialogProps) {
  const d = draft.value;
  if (!isOpen(d)) return null;
  // Each change is kept in the draft and written to the plan (spec 13), so the bar's habit label follows at once.
  const set = (change: Partial<BeginDraft>) => {
    const next = withHour(state, d, change);
    draft.value = next;
    writePlan(state, next, dispatch, now());
  };

  const creating = d.creating;
  const ready = isReady(state, d);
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
              {attunablePlanets(state).map((p) => (
                <option key={p} value={p} selected={p === creating.planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
              ))}
            </select>
            {/* A taken name is kept, and says why Begin waits, as the engine would refuse it. */}
            {takenName(state, d) && <span class="refusal">A habit already has that name</span>}
          </div>
        ) : (
          <div class="control habit">
            <select id="begin-habit" name="habit" value={d.habit ?? ''} onInput={(e) => set({ habit: valueOf(e) || null })}>
              {/* No habit: the session builds no Dignity, and still levels its Hour (spec 15). */}
              <option value="" selected={d.habit === null}>No habit</option>
              {activeHabits(state).map((h) => (
                <option key={h.id} value={h.id} selected={h.id === d.habit}>{`${h.name} · ${PLANET_SYMBOL[h.planet]}`}</option>
              ))}
            </select>
            {attunablePlanets(state).length > 0 && (
              <button type="button" class="quiet" onClick={() => set({ creating: newHabit(state) })}>
                + New habit
              </button>
            )}
          </div>
        )}
      </div>
      <div class="field">
        <label class="label" for="begin-hour">
          Hour
        </label>
        <div class="control hour">
          <select id="begin-hour" name="hour" value={draftHour(state, d)} onInput={(e) => set({ hour: valueOf(e) as Planet })}>
            {hourPlanets(state).map((p) => (
              <option key={p} value={p} selected={p === draftHour(state, d)}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
            ))}
          </select>
        </div>
      </div>
      {/* Both planets: the habit's builds its Dignity, the Hour earns level (ADR 0012). */}
      <HourReadout line={hourReadout(state, d)} />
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
