import type { Signal } from '@preact/signals';
import { breatherLength, elapsedSeconds, habitById, inBivouac, pastPlanSeconds, permits, PLANET_SYMBOL, plannedBegin, remainingSeconds, sessionCells, type Action, type GameState } from '../engine/engine';
import { sender } from './send';
import { BeginFocusDialog, isOpen, reopenDraft, type BeginDraft } from './BeginFocusDialog';
import { timer, wholeMinutes } from './format';

/**
 * The focus clock: a planned session counts down (held while paused, as no
 * time passes), then in overrun counts up past its plan, marked `+`; an
 * untimed one counts up.
 */
export function focusClock(state: GameState): string {
  if (state.session.minutes === null) return timer(Math.floor(elapsedSeconds(state)));
  const past = pastPlanSeconds(state);
  return past > 0 ? `+${timer(Math.floor(past))}` : timer(remainingSeconds(state));
}

/** The plan in its two parts: the habit's name, which a long one clips, and what always shows after it, its planet and the length. Null while the plan is unset. */
function planParts(state: GameState): { habit: string; rest: string } | null {
  const planned = plannedBegin(state);
  if (!planned) return null;
  const h = habitById(state, planned.habit);
  const length = planned.minutes === null ? 'untimed' : `${planned.minutes} min`;
  return { habit: h ? h.name : 'No habit', rest: `${h ? ` ${PLANET_SYMBOL[h.planet]}` : ''} · ${length}` };
}

/** The plan as the session's control shows it, `Writing ☽ · 50 min`, or null while it is unset. */
export function planLabel(state: GameState): string | null {
  const parts = planParts(state);
  return parts && parts.habit + parts.rest;
}

/** The plan's words: a habit's name too long for its place is clipped, its planet and the length never. */
function Plan({ state }: { state: GameState }) {
  const parts = planParts(state);
  if (!parts) return null;
  return (
    <>
      <span class="habit">{parts.habit}</span>
      <span class="rest">{parts.rest}</span>
    </>
  );
}

/**
 * The clock's drawn mark, in ink line with no fill: two thin bars while
 * running (tapping pauses), an outline triangle while paused (tapping resumes).
 */
function ClockMark({ paused }: { paused: boolean }) {
  return (
    <svg class="mark" data-mark={paused ? 'resume' : 'pause'} viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1">
      {paused ? <path d="M3.5 2 L10 6 L3.5 10 Z" stroke-linejoin="miter" /> : <path d="M4 2 V10 M8 2 V10" />}
    </svg>
  );
}

/** A breather: a cup, steaming. */
function Cup() {
  return (
    <svg class="cup" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2 5.5h9v4.5a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3zM11 6.5h1.5a1.75 1.75 0 0 1 0 3.5H11M5 1.25v2M8 1.25v2" />
    </svg>
  );
}

const cells = (n: number): string => `${n} ${n === 1 ? 'cell' : 'cells'}`;

/**
 * What the session has gained and lost, in cells, beside its clock (ADR
 * 0025, Focus keeps the panel): two short readouts, there from the first
 * second at 0, in a place of one width. The full tally is the return report's.
 */
function Cells({ state }: { state: GameState }) {
  const c = sessionCells(state);
  return (
    <div class="cells">
      <p>
        <span class="name">Gained</span>
        <span class="sep"> · </span>
        <span class="value">{cells(c.gained)}</span>
      </p>
      <p>
        <span class="name">Lost</span>
        <span class="sep"> · </span>
        <span class="value">{cells(c.lost)}</span>
      </p>
    </div>
  );
}

export interface SessionBarProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The Begin focus sheet's choices while it is open, else null. */
  begin: Signal<BeginDraft | null>;
}

/**
 * The session's control (spec 03, Focus session; ADR 0024, #368): the one
 * block at the right of the top strip, over the panel's column, the same size
 * in every mode (The No-Shift Rule). In tending it is `Begin focus`, the plan
 * written under its words (`Writing ☽ · 50 min`): with the plan complete,
 * Begin focus starts it at once and the mark beside it drops the sheet to
 * change it; without one, Begin focus drops the sheet. A banked breather is
 * a cup and its minutes at its left (ADR 0025, The breather; #386), a button
 * named `Take breather · 10 min`, in a place of one width that is the strip's
 * own while none is banked: Begin focus takes what the place leaves and
 * clips its plan, so neither is ever pushed out of the block. In a session
 * the block holds the screen's one clock, which pauses and resumes, the
 * habit with its planet and the plan under it, once, what the session has
 * gained and lost in cells (`Cells`), and `End`; while a breather runs it
 * is in breather (`BreatherBar`), and the map stays live beneath it. The
 * honesty report and the return report that follow End are a modal over the
 * whole screen (`Reports`); Begin focus waits for them.
 */
export function SessionBar({ state: s, dispatch, now, begin }: SessionBarProps) {
  if (inBivouac(s)) return <BivouacBar state={s} dispatch={dispatch} now={now} />;
  if (s.session.mode === 'breather') return <BreatherBar state={s} dispatch={dispatch} now={now} />;
  const focus = s.session.mode === 'focus';
  const plan = planLabel(s);
  if (focus) {
    return (
      <section class="session-bar" aria-label="Session" data-mode={s.session.paused ? 'paused' : 'in-focus'}>
        <div class="bar-row">
          <div class="bar-side">
            {/* The clock is the pause control: a button naming its action, with a drawn mark beside the digits. */}
            <button type="button" class="clock" aria-label={s.session.paused ? 'Resume' : 'Pause'} onClick={() => dispatch({ type: s.session.paused ? 'resume' : 'pause', at: now() })}>
              <ClockMark paused={s.session.paused} />
              <span role="timer">{focusClock(s)}</span>
            </button>
            <p class="plan">
              <Plan state={s} />
            </p>
          </div>
          <Cells state={s} />
          <div class="bar-main">
            <button type="button" class="end" onClick={() => dispatch({ type: 'endFocus', at: now() })}>
              End
            </button>
          </div>
        </div>
      </section>
    );
  }
  const banked = breatherLength(s);
  // Whether a session may begin now on some plan: tending, with no report owed or shown.
  const may = permits(s, { type: 'beginFocus', habit: null, minutes: null }) === true;
  const sheet = may && isOpen(begin.value) ? begin.value : null;
  const planned = plannedBegin(s);
  /** Begin focus: at once from a complete plan, else it opens the sheet. */
  const beginNow = () => {
    if (planned) dispatch({ type: 'beginFocus', ...planned, at: now() });
    else begin.value = reopenDraft(s, begin.value);
  };
  // Drawn disabled while a report is owed, as the engine would not begin now.
  const beginWaits = planned ? permits(s, { type: 'beginFocus', ...planned }) !== true : !may;
  return (
    <section class="session-bar" aria-label="Session" data-mode={s.session.mode}>
      <div class="bar-row">
        {/* The banked breather's place, kept while none is banked. */}
        <div class="bar-cup">
          {banked !== null && (
            <button type="button" class="take-breather" aria-label={`Take breather · ${wholeMinutes(banked)} min`} disabled={permits(s, { type: 'takeBreather' }) !== true} onClick={() => dispatch({ type: 'takeBreather', at: now() })}>
              <Cup />
              <span class="sub">{`${wholeMinutes(banked)} min`}</span>
            </button>
          )}
        </div>
        <div class="bar-main">
          <span class="begin" data-planned={plan !== null || undefined}>
            <button type="button" aria-describedby={plan === null ? undefined : 'session-plan'} disabled={beginWaits} aria-expanded={planned ? undefined : sheet !== null} onClick={beginNow}>
              Begin focus
            </button>
            {/* The plan, written on the button under its words, and read after its name as what it begins. */}
            <span class="plan" id="session-plan">
              <Plan state={s} />
            </span>
            {planned && (
              <button type="button" class="plan-toggle" disabled={!may} aria-label="Change plan" aria-expanded={sheet !== null} onClick={() => (begin.value = sheet ? null : reopenDraft(s, begin.value))}>
                <svg class="mark" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M2.5 4.5 L6 8 L9.5 4.5" />
                </svg>
              </button>
            )}
          </span>
        </div>
        {sheet && (
          <div class="sheet">
            <BeginFocusDialog state={s} draft={begin} dispatch={dispatch} now={now} />
          </div>
        )}
      </div>
    </section>
  );
}

interface ControlProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The session's control while a breather runs (spec 03, Breather): the mode
 * named, `Breather`, its clock counting down the time left, what the hive
 * has gained and lost in cells since it was taken, and its one action,
 * `Return early`. It is a mode of the control, not a screen: the map,
 * ledger and Inspector stay live beneath it, and stepping away is the player's choice.
 */
function BreatherBar({ state: s, dispatch, now }: ControlProps) {
  const b = s.breather;
  return (
    <section class="session-bar" aria-label="Session" data-mode="breather">
      <div class="bar-row">
        <div class="bar-side">
          <p class="clock">
            <span role="timer">{timer(b ? Math.max(0, b.length - b.elapsed) : 0)}</span>
          </p>
          <p class="plan mode">Breather</p>
        </div>
        <Cells state={s} />
        <div class="bar-main">
          <button type="button" class="return-early" onClick={() => dispatch({ type: 'endBreather', at: now() })}>
            Return early
          </button>
        </div>
      </div>
    </section>
  );
}

/**
 * The session's control in the bivouac (spec 06, UI): the mode named, `Bivouac`,
 * and its one action, `Take flight`, which leaves it for the attempt on the
 * chosen shell, in tending. No focus session or breather begins here.
 */
function BivouacBar({ state: s, dispatch, now }: ControlProps) {
  const send = sender(s, dispatch, now);
  return (
    <section class="session-bar" aria-label="Session" data-mode="bivouac">
      <div class="bar-row">
        <div class="bar-side">
          <p class="plan mode">Bivouac</p>
        </div>
        <div class="bar-main">
          <button type="button" class="take-flight" disabled={permits(s, { type: 'leaveBivouac' }) !== true} onClick={() => send({ type: 'leaveBivouac' })}>
            Take flight
          </button>
        </div>
      </div>
    </section>
  );
}
