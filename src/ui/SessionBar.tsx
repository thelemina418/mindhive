import { useSignal, type Signal } from '@preact/signals';
import { breatherLength, elapsedSeconds, habitById, inBivouac, pastPlanSeconds, permits, PLANET_SYMBOL, plannedBegin, remainingSeconds, showsSwarm, swarmAsks, type Action, type GameState } from '../engine/engine';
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
 * session it holds the clock, which pauses and resumes, and `End`, with the
 * tending controls drawn disabled beside them, on the same one row: the bar
 * is one height in every mode (DESIGN.md, The No-Shift Rule). With a breather banked, it also
 * offers `Take breather · 10 min`; while one runs, the bar is in breather
 * (`BreatherBar`), and the map stays live beneath it. The
 * honesty report and the return report that follow End are drawn beneath it
 * (`Reports`); Begin focus waits for them.
 */
export function SessionBar({ state: s, dispatch, now, begin }: SessionBarProps) {
  if (inBivouac(s)) return <BivouacBar state={s} dispatch={dispatch} now={now} />;
  if (s.session.mode === 'breather') return <BreatherBar state={s} dispatch={dispatch} now={now} />;
  const focus = s.session.mode === 'focus';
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
        {/* The clock is the pause control: a button naming its action, with an engraved mark beside the digits. */}
        {focus && (
          <button type="button" class="clock" aria-label={s.session.paused ? 'Resume' : 'Pause'} onClick={() => dispatch({ type: s.session.paused ? 'resume' : 'pause', at: now() })}>
            <ClockMark paused={s.session.paused} />
            <span role="timer">{focusClock(s)}</span>
          </button>
        )}
        {/* The tending controls, each drawn disabled while `permits` refuses it: in focus, and while a report is owed. */}
        <p class="plan">{plan ?? ''}</p>
        <div class="bar-main">
          {focus && (
            <button type="button" class="end" onClick={end}>
              End
            </button>
          )}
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
          {showsSwarm(s) && <Swarm state={s} dispatch={dispatch} now={now} />}
        </div>
        {sheet && (
          <div class="sheet">
            <BeginFocusDialog state={s} draft={begin} dispatch={dispatch} now={now} />
          </div>
        )}
      </div>
    </header>
  );
}

interface ControlProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * Swarm (spec 06, UI): a tending control, shown once any shell has fallen and
 * drawn disabled while `permits` waits (focus, a breather, a report owed).
 * From a fallen shell it swarms at once. From one still standing it asks
 * once, in one line (`Swarm · Gamaliel stands · no bounty`), with `Swarm`
 * and `Stay`: the asking is UI state, never saved.
 */
function Swarm({ state: s, dispatch, now }: ControlProps) {
  const asking = useSignal(false);
  const send = sender(s, dispatch, now);
  const may = permits(s, { type: 'swarm' }) === true;
  const ask = swarmAsks(s);
  if (asking.value && may && ask !== null) {
    return (
      <span class="swarm-ask">
        <span class="readout">{ask}</span>
        <button type="button" onClick={() => ((asking.value = false), send({ type: 'swarm' }))}>
          Swarm
        </button>
        <button type="button" onClick={() => (asking.value = false)}>
          Stay
        </button>
      </span>
    );
  }
  return (
    <button type="button" class="swarm" disabled={!may} onClick={() => (ask === null ? send({ type: 'swarm' }) : (asking.value = true))}>
      Swarm
    </button>
  );
}

/**
 * The session bar while a breather runs (spec 03, Breather): the mode named,
 * `Breather`, its clock counting down the time left, and its one action,
 * `Return early`. It is a mode of the bar, not a screen: the map, ledger and
 * Inspector stay live beneath it, and stepping away is the player's choice.
 */
function BreatherBar({ state: s, dispatch, now }: ControlProps) {
  const b = s.breather;
  return (
    <header class="session-bar" aria-label="Session" data-mode="breather">
      <div class="bar-row">
        <p class="plan mode">Breather</p>
        <p class="clock">
          <span role="timer">{timer(b ? Math.max(0, b.length - b.elapsed) : 0)}</span>
        </p>
        <div class="bar-main">
          <button type="button" class="return-early" onClick={() => dispatch({ type: 'endBreather', at: now() })}>
            Return early
          </button>
        </div>
      </div>
    </header>
  );
}

/**
 * The session bar in the bivouac (spec 06, UI): the mode named, `Bivouac`,
 * and its one action, `Take flight`, which leaves it for the attempt on the
 * chosen shell, in tending. No focus session or breather begins here.
 */
function BivouacBar({ state: s, dispatch, now }: ControlProps) {
  const send = sender(s, dispatch, now);
  return (
    <header class="session-bar" aria-label="Session" data-mode="bivouac">
      <div class="bar-row">
        <p class="plan mode">Bivouac</p>
        <div class="bar-main">
          <button type="button" class="take-flight" disabled={permits(s, { type: 'leaveBivouac' }) !== true} onClick={() => send({ type: 'leaveBivouac' })}>
            Take flight
          </button>
        </div>
      </div>
    </header>
  );
}
