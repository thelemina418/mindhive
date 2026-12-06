import type { Signal } from '@preact/signals';
import { breatherLength, elapsedSeconds, habitById, pastPlanSeconds, permits, PLANET_SYMBOL, plannedBegin, remainingSeconds, type Action, type GameState } from '../engine/engine';
import { BeginFocusDialog, isOpen, reopenDraft, type BeginDraft } from './BeginFocusDialog';
import { wholeMinutes } from './format';

/** The clock as `M:SS`, rounded up to the whole second (a count-up passes whole seconds already); minutes run past 60. */
export function timer(seconds: number): string {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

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

/** The plan as the bar shows it in tending, `Writing ☽ · 50 min`, or null while it is unset. */
export function planLabel(state: GameState): string | null {
  const planned = plannedBegin(state);
  if (!planned) return null;
  const h = habitById(state, planned.habit);
  return `${h ? `${h.name} ${PLANET_SYMBOL[h.planet]}` : 'No habit'} · ${planned.minutes === null ? 'untimed' : `${planned.minutes} min`}`;
}

/**
 * The clock's engraved mark, in gold line with no fill: two thin bars while
 * running (tapping pauses), an outline triangle while paused (tapping resumes).
 */
function ClockMark({ paused }: { paused: boolean }) {
  return (
    <svg class="mark" data-mark={paused ? 'resume' : 'pause'} viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1">
      {paused ? <path d="M3.5 2 L10 6 L3.5 10 Z" stroke-linejoin="miter" /> : <path d="M4 2 V10 M8 2 V10" />}
    </svg>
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
 * The session bar (spec 03, Focus session). In tending it shows the plan and
 * `Begin focus`: with the plan complete, Begin focus starts it at once and `▾`
 * drops the sheet to change it; without one, Begin focus drops the sheet. In a
 * session it holds the clock, which pauses and resumes, and `End`. With a
 * breather banked, tending also offers `Take breather · 10 min`; while one
 * runs, the bar holds `Return early` (its calm screen is `BreatherNote`). The
 * honesty report and the return report that follow End are drawn beneath it
 * (`Reports`); Begin focus waits for them.
 */
export function SessionBar({ state: s, dispatch, now, begin }: SessionBarProps) {
  const focus = s.session.mode === 'focus';
  const breather = s.session.mode === 'breather';
  const banked = breatherLength(s);
  // Whether a session may begin now on some plan: tending, with no report owed or shown.
  const may = permits(s, { type: 'beginFocus', habit: null, minutes: null }) === true;
  const sheet = may && isOpen(begin.value) ? begin.value : null;
  const planned = plannedBegin(s);
  const plan = planLabel(s);
  const end = () => dispatch({ type: 'endFocus', at: now() });
  /** Begin focus: at once from a complete plan, else it opens the sheet. */
  const beginNow = () => {
    if (planned) dispatch({ type: 'beginFocus', ...planned, at: now() });
    else begin.value = reopenDraft(s, begin.value);
  };
  // Drawn disabled outside tending, as the engine would not begin now.
  const beginWaits = planned ? permits(s, { type: 'beginFocus', ...planned }) !== true : !may;
  return (
    <header class="session-bar" aria-label="Session" data-mode={focus ? (s.session.paused ? 'paused' : 'in-focus') : s.session.mode}>
      <div class="bar-row">
        {focus ? (
          <>
            {/* The clock is the pause control: a button naming its action, with an engraved mark beside the digits. */}
            <button type="button" class="clock" aria-label={s.session.paused ? 'Resume' : 'Pause'} onClick={() => dispatch({ type: s.session.paused ? 'resume' : 'pause', at: now() })}>
              <ClockMark paused={s.session.paused} />
              <span role="timer">{focusClock(s)}</span>
            </button>
            <div class="bar-main">
              <button type="button" onClick={end}>
                End
              </button>
            </div>
          </>
        ) : breather ? (
          <div class="bar-main">
            <button type="button" onClick={() => dispatch({ type: 'endBreather', at: now() })}>
              Return early
            </button>
          </div>
        ) : (
          <>
            <p class="plan">{plan ?? ''}</p>
            <div class="bar-main">
              <span class="begin">
                <button type="button" disabled={beginWaits} aria-expanded={planned ? undefined : sheet !== null} onClick={beginNow}>
                  Begin focus
                </button>
                {planned && (
                  <button type="button" class="plan-toggle" disabled={!may} aria-label="Change plan" aria-expanded={sheet !== null} onClick={() => (begin.value = sheet ? null : reopenDraft(s, begin.value))}>
                    ▾
                  </button>
                )}
              </span>
              {banked !== null && (
                <button type="button" class="take-breather" disabled={permits(s, { type: 'takeBreather' }) !== true} onClick={() => dispatch({ type: 'takeBreather', at: now() })}>
                  {`Take breather · ${wholeMinutes(banked)} min`}
                </button>
              )}
            </div>
          </>
        )}
        {sheet && (
          <div class="sheet">
            <BeginFocusDialog state={s} draft={begin} dispatch={dispatch} now={now} />
          </div>
        )}
      </div>
    </header>
  );
}
