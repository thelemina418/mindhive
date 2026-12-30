import type { Signal } from '@preact/signals';
import { isBanished, breatherLength, breatherRate, elapsedSeconds, fallen, habitById, pastPlanSeconds, permits, playsOn, PLANET_SYMBOL, plannedBegin, remainingSeconds, shellById, shellOf, within, type Action, type GameState } from '../engine/engine';
import { isOpen, mayOpen, reopenDraft, type BeginDraft } from './BeginFocusDialog';
import { LevelWay } from './PlanetLevels';
import { Cup } from './sessionArt';
import { timer, wholeMinutes } from './format';
import { phone } from './phone';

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

/** The plan in its three parts: its planet's symbol, its habit's name or the planet's with none, which a long one clips, and the length. Null while the plan is unset. */
function planParts(state: GameState): { sign: string; what: string; rest: string } | null {
  const planned = plannedBegin(state);
  if (!planned) return null;
  const length = planned.minutes === null ? 'untimed' : `${planned.minutes} min`;
  return { sign: `${PLANET_SYMBOL[planned.planet]} `, what: habitById(state, planned.habit)?.name ?? planned.planet, rest: ` · ${length}` };
}

/** The plan as the session's control shows it, `☿ Writing · 50 min`, or with no habit `☿ Mercury · 50 min`; null while it is unset. */
export function planLabel(state: GameState): string | null {
  const parts = planParts(state);
  return parts && parts.sign + parts.what + parts.rest;
}

/** The plan's words: a habit's name too long for its place is clipped, its planet's symbol and the length never. */
function Plan({ state }: { state: GameState }) {
  const parts = planParts(state);
  if (!parts) return null;
  return (
    <>
      <span class="rest">{parts.sign}</span>
      <span class="what">{parts.what}</span>
      <span class="rest">{parts.rest}</span>
    </>
  );
}

/**
 * While a session runs after a shell's heart is taken, one short line
 * under the plan says so (#400): while cells of the shell's are left the
 * hive plays on toward its completion (spec 06, Between shells), `plays on
 * to its every cell`, and then, `swarm when you’re done`; and once the other
 * hive has taken over, that it has (#602).
 * On a phone its second part takes a line of its own. Null before any of it.
 */
function Fell({ state }: { state: GameState }) {
  const { half } = state.session;
  const fell = fallen(state);
  if (!fell && half === undefined) return null;
  return (
    <p class="fell" data-over={(!fell && half !== undefined) || undefined}>
      <span class="who">{isBanished(fell || half === undefined ? shellOf(state) : shellById(half.shell))}</span>
      <span class="dot"> · </span>
      <span class="then">{!fell ? `now at ${within(shellOf(state))}` : playsOn(state) ? 'plays on to its every cell' : 'swarm when you’re done'}</span>
    </p>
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
 * Begin focus starts it at once and the mark beside it opens the Begin focus
 * sheet to change it; without one, Begin focus opens the sheet, a modal
 * over the whole screen (`BeginFocusDialog`; #387). A banked breather is
 * a cup and its minutes at its left (ADR 0025, The breather; #386), a button
 * named `Take breather · 10 min`, in a place of one width that is the strip's
 * own while none is banked: Begin focus takes what the place leaves and
 * clips its plan, so neither is ever pushed out of the block. In a session
 * the block holds the screen's one clock, which pauses and resumes, the
 * habit with its planet and the plan under it, once, its planet's level
 * filling under it as a hairline (`LevelWay`), and `End` (what the
 * session has gained and lost is on the session's line, under the map), and
 * once the shell has fallen a line under the plan saying so (`Fell`); while a breather runs it
 * is in breather (`BreatherBar`), and the map stays live beneath it. The
 * honesty report and the return report that follow End are a modal over the
 * whole screen (`Reports`); Begin focus waits for them.
 */
export function SessionBar({ state: s, dispatch, now, begin }: SessionBarProps) {
  if (s.session.mode === 'breather') return <BreatherBar state={s} dispatch={dispatch} now={now} />;
  const focus = s.session.mode === 'focus';
  const plan = planLabel(s);
  if (focus) {
    const pauses = s.session.paused ? 'Resume' : 'Pause';
    const pause = () => dispatch({ type: s.session.paused ? 'resume' : 'pause', at: now() });
    return (
      <section class="session-bar" aria-label="Session" data-mode={s.session.paused ? 'paused' : 'in-focus'}>
        <div class="bar-row">
          <div class="bar-side">
            {/* The clock is the pause control: a button naming its action, with a drawn mark beside the digits. */}
            {phone.value ? (
              <p class="clock">
                <span role="timer">{focusClock(s)}</span>
              </p>
            ) : (
              <button type="button" class="clock" aria-label={pauses} onClick={pause}>
                <ClockMark paused={s.session.paused} />
                <span role="timer">{focusClock(s)}</span>
              </button>
            )}
            <div class="plan-line">
              <p class="plan">
                <Plan state={s} />
              </p>
              <LevelWay state={s} />
            </div>
            <Fell state={s} />
          </div>
          <div class="bar-main">
            {/* On a phone the clock only reads, and what pauses it is by the thumb (#640). */}
            {phone.value && (
              <button type="button" class="pause" onClick={pause}>
                {pauses}
              </button>
            )}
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
  const may = mayOpen(s);
  // Whether the Begin focus sheet is open: a modal over the whole screen, which `App` draws.
  const open = may && isOpen(begin.value);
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
            <button type="button" aria-describedby={plan === null ? undefined : 'session-plan'} disabled={beginWaits} aria-haspopup={planned ? undefined : 'dialog'} aria-expanded={planned ? undefined : open} onClick={beginNow}>
              Begin focus
            </button>
            {/* The plan, written on the button under its words, and read after its name as what it begins. */}
            <span class="plan" id="session-plan">
              <Plan state={s} />
            </span>
            {planned && (
              <button type="button" class="plan-toggle" disabled={!may} aria-label="Change plan" aria-haspopup="dialog" aria-expanded={open} onClick={() => (begin.value = reopenDraft(s, begin.value))}>
                <svg class="mark" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">
                  <path d="M2.5 4.5 L6 8 L9.5 4.5" />
                </svg>
              </button>
            )}
          </span>
        </div>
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
 * named with the rate the hive plays at, `Breather · hive ×2`, its clock counting down the time left, and its one action,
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
          <p class="plan mode">{`Breather · hive ×${breatherRate()}`}</p>
          <Fell state={s} />
        </div>
        <div class="bar-main">
          <button type="button" class="return-early" onClick={() => dispatch({ type: 'endBreather', at: now() })}>
            Return early
          </button>
        </div>
      </div>
    </section>
  );
}
