/**
 * The session planner, titled `Begin focus` (ADR 0025, Beginning a session;
 * ADR 0037; spec 10, part 1): a centred sheet over the whole screen, a modal
 * dialog (`Modal`). `Begin focus` with no complete plan opens it, and so does
 * the plan's change control (`SessionBar.tsx`). On it, from the top:
 *
 *   Planet   the seven, one chosen (`PlanetChoice.tsx`), and under them what
 *            the chosen one means, then what the session strengthens and the
 *            way to its next free level (`PlannedPlanet.tsx`); before one is
 *            chosen, what each of the seven means.
 *   Habit    chips, the planet's own, once one is chosen: `No habit` first,
 *            and `New habit` last, which opens its name in its own place.
 *   Length   five large choices: 25, 50, 90, custom, with its number
 *            written in place, and untimed.
 *   One line the breather the session banks; or, in the same place, why
 *            Begin waits.
 *   Close, quiet, and Begin, large, in honey.
 *
 * Choosing a planet chooses the habit its last session was labelled with.
 * Every change is written to the plan at once, so a planet is changed in two
 * presses and the control's plan label follows. Enter in a field begins,
 * and focus opens on Begin when the plan is complete, so Enter begins from
 * there too. Esc, Close or a press on the scrim closes it and keeps the
 * draft; focus goes back to the control that opened it.
 */
import { useSignal, type Signal } from '@preact/signals';
import { useLayoutEffect, useRef } from 'preact/hooks';
import { habitsUnder, isNewHabit, lastLabel, permits, planDraft, plannedBreather, settlePlan, TUNING, type Action, type GameState, type PlanDraft } from '../engine/engine';
import { wholeMinutes } from './format';
import { Modal } from './Modal';
import { PlanetChoice, PlanetMeanings } from './PlanetChoice';
import { PlannedPlanet } from './PlannedPlanet';
import { Cup, LengthMark } from './sessionArt';

const LENGTHS = TUNING.focusLengths;

/**
 * What the player has chosen so far in the Begin focus sheet: UI state, never
 * saved. A Plan draft's planet and habit, with the length as its fields hold it; `planOf`
 * reads it as the Plan draft the engine settles.
 */
export interface BeginDraft extends Omit<PlanDraft, 'length'> {
  /** The chosen preset length in minutes, used while `custom` is null and `untimed` false. */
  readonly minutes: number;
  /** The custom length as typed, or null while a preset or untimed is chosen. */
  readonly custom: string | null;
  /** Whether untimed is chosen: the session counts up instead of down. */
  readonly untimed: boolean;
  /** Set once the sheet is dismissed (a press on the scrim, Esc or Close): the draft is kept for its next opening. */
  readonly closed?: boolean;
}

/** Whether the sheet is open on `draft`: there is one, and it has not been dismissed. */
export const isOpen = (draft: BeginDraft | null): draft is BeginDraft => draft !== null && !draft.closed;

/** The draft the sheet opens on: the one kept from a dismissal, else a fresh one from the plan. */
export const reopenDraft = (state: GameState, kept: BeginDraft | null): BeginDraft => (kept?.closed ? { ...kept, closed: false } : openDraft(state));

/** The Plan draft the sheet holds: its length from the fields, NaN for custom text that does not read. */
const planOf = (d: BeginDraft): PlanDraft => ({
  planet: d.planet,
  habit: d.habit,
  length: d.untimed ? 'untimed' : d.custom === null ? d.minutes : d.custom.trim() ? Number(d.custom) : NaN,
});

/**
 * Begins focus from the draft, stamped with `at`, in one action: a habit
 * being made is made by the engine as the session begins. Returns whether it
 * began; a draft the engine would refuse (`settlePlan`) sends nothing.
 */
export function beginFromDraft(state: GameState, d: BeginDraft, dispatch: (action: Action) => void, at: number): boolean {
  const { planet, habit, minutes, refusal } = settlePlan(state, planOf(d));
  if (refusal || planet === null) return false;
  dispatch({ type: 'beginFocus', planet, habit, minutes, at });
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
  dispatch({ type: 'setPlan', planet: plan.planet ?? undefined, habit: plan.habit, length: reads ? plan.length : undefined, at });
}

/** The draft the sheet opens with: the engine's (`planDraft`), its length in the fields. */
export function openDraft(state: GameState): BeginDraft {
  const { planet, habit, length } = planDraft(state);
  const preset = typeof length === 'number' && LENGTHS.presets.includes(length);
  return {
    planet,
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

/** Whether a session may begin now on some plan: tending, with no report owed or shown. The sheet is open only then. */
export const mayOpen = (state: GameState): boolean => permits(state, { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null }) === true;

/** Moves focus to the field `selector` names in the sheet when `on` turns true: a choice that opens a field puts the caret in it, before the next paint, so no key typed after the press is lost. */
function useFieldFocus(on: boolean, selector: string) {
  const was = useRef(on);
  useLayoutEffect(() => {
    if (on && !was.current) document.querySelector<HTMLElement>(`.begin-focus ${selector}`)?.focus();
    was.current = on;
  }, [on]);
}

/** The Begin focus sheet, while it is open. */
export function BeginFocusDialog({ state, draft, dispatch, now }: BeginFocusDialogProps) {
  const d = draft.value;
  return isOpen(d) && mayOpen(state) ? <Sheet state={state} d={d} draft={draft} dispatch={dispatch} now={now} /> : null;
}

function Sheet({ state, d, draft, dispatch, now }: BeginFocusDialogProps & { d: BeginDraft }) {
  // Each change is kept in the draft and written to the plan, so the control's plan follows at once.
  const set = (change: Partial<BeginDraft>) => {
    const next = { ...d, ...change };
    draft.value = next;
    writePlan(state, next, dispatch, now());
  };
  // The habit being made, if one is; else the one chosen, if any.
  const creating = isNewHabit(d.habit) ? d.habit : null;
  const custom = !d.untimed && d.custom !== null;
  const settled = settlePlan(state, planOf(d));
  const begin = () => {
    if (beginFromDraft(state, d, dispatch, now())) draft.value = null;
  };
  // The own line being written: Esc or a press on the scrim lets it be before it closes the sheet.
  const writing = useSignal<string | null>(null);
  // The plan is already saved; closing keeps the draft too, for the sheet's next opening.
  const close = () => (draft.value = { ...d, closed: true });
  useFieldFocus(creating !== null, 'input[name="name"]');
  useFieldFocus(custom, 'input[name="minutes"]');
  // Focus opens on Begin when the plan is complete, else on what it lacks.
  const opensOn = settled.refusal === null ? '.go' : d.planet === null ? '.planet-choice button' : creating ? 'input[name="name"]' : custom ? 'input[name="minutes"]' : '.chips [aria-pressed="true"]';
  const { planet } = d;
  return (
    <Modal
      class="begin-modal"
      card="begin-focus"
      label="Begin focus"
      kind="begin"
      onDismiss={() => (writing.value === null ? close() : (writing.value = null))}
      opensOn={opensOn}
      // Enter in a field begins, as Begin would.
      onKeyDown={(e) => {
        if (e.key !== 'Enter' || !(e.target instanceof HTMLInputElement)) return;
        e.preventDefault();
        begin();
      }}
    >
      <h2 class="title">Begin focus</h2>
      <PlanetChoice
        state={state}
        chosen={planet}
        onChoose={(p) => {
          writing.value = null;
          // A habit being named stays, to be made under the planet now chosen.
          set({ planet: p, habit: creating ?? lastLabel(state, p) });
        }}
      />
      {planet === null ? (
        <PlanetMeanings state={state} />
      ) : (
        <>
          <PlannedPlanet
            state={state}
            planet={planet}
            minutes={settled.refusals.includes('length') ? null : settled.minutes}
            writing={writing}
            onOwn={(line) => dispatch({ type: 'setOwnLine', planet, line, at: now() })}
          />
          <span class="label" id="begin-habit">
            Habit
          </span>
          <div class="chips" role="group" aria-labelledby="begin-habit">
            <button type="button" class="chip" aria-pressed={d.habit === null} onClick={() => set({ habit: null })}>
              No habit
            </button>
            {habitsUnder(state, planet).map((h) => (
              <button key={h.id} type="button" class="chip" aria-pressed={h.id === d.habit} onClick={() => set({ habit: h.id })}>
                <span class="name">{h.name}</span>
              </button>
            ))}
            {creating ? (
              // The chip, opened in its place: the name of a habit under the planet chosen.
              <input class="new-habit" name="name" type="text" placeholder="Name" aria-label="New habit name" maxLength={40} value={creating.name} onInput={(e) => set({ habit: { name: valueOf(e) } })} />
            ) : (
              <button type="button" class="chip new" onClick={() => set({ habit: { name: '' } })}>
                New habit
              </button>
            )}
          </div>
        </>
      )}
      <span class="label" id="begin-length">
        Length
      </span>
      <div class="lengths" role="group" aria-labelledby="begin-length">
        {LENGTHS.presets.map((m) => (
          <button key={m} type="button" class="length" aria-pressed={!d.untimed && d.custom === null && d.minutes === m} onClick={() => set({ minutes: m, custom: null, untimed: false })}>
            <b class="figure">{m}</b> <span class="unit">min</span>
          </button>
        ))}
        {custom ? (
          // Custom, chosen: its number is written in place.
          <span class="length" data-on="">
            <input class="figure" name="minutes" type="number" inputMode="numeric" min={LENGTHS.min} max={LENGTHS.max} step={1} value={d.custom ?? ''} aria-label="Minutes" onInput={(e) => set({ custom: valueOf(e) })} />
            <span class="unit">custom</span>
          </span>
        ) : (
          <button type="button" class="length" aria-pressed={false} onClick={() => set({ custom: d.custom ?? '', untimed: false })}>
            <span class="figure">
              <LengthMark mark="blank" />
            </span>
            <span class="unit">custom</span>
          </button>
        )}
        <button type="button" class="length" aria-pressed={d.untimed} onClick={() => set({ untimed: true })}>
          <span class="figure">
            <LengthMark mark="on" />
          </span>
          <span class="unit">untimed</span>
        </button>
      </div>
      <Will state={state} d={d} />
      <div class="begin-actions">
        <button type="button" class="quiet" onClick={close}>
          Close
        </button>
        <button type="button" class="primary go" disabled={settled.refusal !== null} onClick={begin}>
          Begin
        </button>
      </div>
    </Modal>
  );
}

/**
 * The one line for what the session banks (by the banking rule,
 * `plannedBreather`). While Begin waits on a planet, on a name another habit
 * has, or on a length that is none, the line says so in the same place.
 */
function Will({ state, d }: { state: GameState; d: BeginDraft }) {
  const settled = settlePlan(state, planOf(d));
  const why = settled.refusal === 'planet' ? 'Choose a planet' : settled.refusal === 'nameTaken' ? 'A habit already has that name' : settled.refusals.includes('length') ? `A length is ${LENGTHS.min} to ${LENGTHS.max} minutes` : null;
  if (why !== null) {
    return (
      <p class="will" aria-live="polite">
        <span class="refusal">{why}</span>
      </p>
    );
  }
  const breather = plannedBreather(settled.minutes);
  const banks = breather === null ? 'no breather' : 'banks' in breather ? `${wholeMinutes(breather.banks)} min breather` : `a breather after ${wholeMinutes(breather.after)} min`;
  return (
    <p class="will" aria-live="polite">
      <span class="readout">
        <Cup />
        <span class="name">Banks</span>
        <span class="sep"> · </span>
        <b>{banks}</b>
      </span>
    </p>
  );
}
