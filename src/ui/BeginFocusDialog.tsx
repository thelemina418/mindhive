import type { Signal } from '@preact/signals';
import { activeHabits, attunablePlanets, isNewHabit, planDraft, PLANET_SYMBOL, settlePlan, TUNING, type Action, type GameState, type Planet, type PlanDraft } from '../engine/engine';

const LENGTHS = TUNING.focusLengths;

/**
 * What the player has chosen so far in the Begin focus sheet: UI state, never
 * saved. A Plan draft's habit, with the length as its fields hold it; `planOf`
 * reads it as the Plan draft the engine settles.
 */
export interface BeginDraft extends Omit<PlanDraft, 'length'> {
  /** The chosen preset length in minutes, used while `custom` is null and `untimed` false. */
  readonly minutes: number;
  /** The custom length as typed, or null while a preset or untimed is chosen. */
  readonly custom: string | null;
  /** Whether untimed is chosen: the session counts up instead of down. */
  readonly untimed: boolean;
  /** Set once the sheet is dismissed (an outside press, Esc or Close): the draft is kept for its next opening. */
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

/** The Plan draft the sheet holds: its length from the fields, NaN for custom text that does not read. */
const planOf = (d: BeginDraft): PlanDraft => ({
  habit: d.habit,
  length: d.untimed ? 'untimed' : d.custom === null ? d.minutes : d.custom.trim() ? Number(d.custom) : NaN,
});

/**
 * Begins focus from the draft, stamped with `at`, in one action: a habit
 * being made is made by the engine as the session begins. Returns whether it
 * began; a draft the engine would refuse (`settlePlan`) sends nothing.
 */
export function beginFromDraft(state: GameState, d: BeginDraft, dispatch: (action: Action) => void, at: number): boolean {
  const { habit, minutes, refusal } = settlePlan(state, planOf(d));
  if (refusal) return false;
  dispatch({ type: 'beginFocus', habit, minutes, at });
  return true;
}

/**
 * Writes the draft to the plan with `setPlan`, which keeps what the plan may
 * hold (a habit still being made leaves the plan's habit). A length that
 * does not read is left out, as `setPlan` refuses the whole change for it.
 */
function writePlan(state: GameState, d: BeginDraft, dispatch: (action: Action) => void, at: number): void {
  const plan = planOf(d);
  const reads = !settlePlan(state, plan).refusals.includes('length');
  dispatch({ type: 'setPlan', habit: plan.habit, length: reads ? plan.length : undefined, at });
}

/** A new habit's starting choice: no name yet, on the first planet free to take one. */
const newHabit = (state: GameState) => ({ name: '', planet: attunablePlanets(state)[0]! });

/** The draft the sheet opens with: the engine's (`planDraft`), its length in the fields. */
export function openDraft(state: GameState): BeginDraft {
  const { habit, length } = planDraft(state);
  const preset = typeof length === 'number' && LENGTHS.presets.includes(length);
  return {
    habit,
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

/** The Begin focus sheet: a habit (a new one, or none) and a length, then Begin. */
export function BeginFocusDialog({ state, draft, dispatch, now }: BeginFocusDialogProps) {
  const d = draft.value;
  if (!isOpen(d)) return null;
  // Each change is kept in the draft and written to the plan, so the bar's plan follows at once.
  const set = (change: Partial<BeginDraft>) => {
    const next = { ...d, ...change };
    draft.value = next;
    writePlan(state, next, dispatch, now());
  };

  // The habit being made, if one is; else the one chosen, if any.
  const creating = isNewHabit(d.habit) ? d.habit : null;
  const chosen = isNewHabit(d.habit) ? null : d.habit;
  const settled = settlePlan(state, planOf(d));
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
            <input id="begin-habit" name="name" type="text" placeholder="Name" value={creating.name} onInput={(e) => set({ habit: { ...creating, name: valueOf(e) } })} />
            <select name="planet" aria-label="Planet" value={creating.planet} onInput={(e) => set({ habit: { ...creating, planet: valueOf(e) as Planet } })}>
              {attunablePlanets(state).map((p) => (
                <option key={p} value={p} selected={p === creating.planet}>{`${PLANET_SYMBOL[p]} ${p}`}</option>
              ))}
            </select>
            {/* A taken name is kept, and says why Begin waits, as the engine would refuse it. */}
            {settled.refusal === 'nameTaken' && <span class="refusal">A habit already has that name</span>}
          </div>
        ) : (
          <div class="control habit">
            <select id="begin-habit" name="habit" value={chosen ?? ''} onInput={(e) => set({ habit: valueOf(e) || null })}>
              <option value="" selected={d.habit === null}>
                No habit
              </option>
              {activeHabits(state).map((h) => (
                <option key={h.id} value={h.id} selected={h.id === d.habit}>{`${h.name} · ${PLANET_SYMBOL[h.planet]}`}</option>
              ))}
            </select>
            {attunablePlanets(state).length > 0 && (
              <button type="button" class="quiet" onClick={() => set({ habit: newHabit(state) })}>
                + New habit
              </button>
            )}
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
              <button key={m} type="button" aria-pressed={!d.untimed && d.custom === null && d.minutes === m} onClick={() => set({ minutes: m, custom: null, untimed: false })}>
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
      <div class="begin-actions">
        {/* The plan is already saved; Close keeps the draft too, for the sheet's next opening. */}
        <button type="button" class="quiet" onClick={() => (draft.value = { ...d, closed: true })}>
          Close
        </button>
        <button type="button" class="primary" disabled={settled.refusal !== null} onClick={begin}>
          Begin
        </button>
      </div>
    </section>
  );
}
