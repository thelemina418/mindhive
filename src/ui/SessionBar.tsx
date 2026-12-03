import type { Signal } from '@preact/signals';
import { breatherLength, elapsedSeconds, habitById, hasUnseen, pastPlanSeconds, permits, PLANET_SYMBOL, plannedBegin, remainingSeconds, TUNING, type Action, type GameState } from '../engine/engine';
import { BeginFocusDialog, beginFromDraft, isOpen, reopenDraft, type BeginDraft } from './BeginFocusDialog';
import { wholeMinutes } from './format';
import type { View } from './appProps';

/** The clock as `M:SS`, rounded up to the whole second (a count-up passes whole seconds already); minutes run past 60. */
export function timer(seconds: number): string {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The mode as the bar knows it: the key the stylesheet reads as `data-mode`. */
type BarMode = 'tending' | 'in-focus' | 'paused' | 'breather' | 'bivouac';

function barMode(state: GameState): BarMode {
  const { session } = state;
  if (session.mode === 'focus') return session.paused ? 'paused' : 'in-focus';
  if (state.breather) return 'breather';
  return state.bivouac ? 'bivouac' : 'tending';
}

const STATUS_WORD: Record<BarMode, string> = {
  tending: 'Tending',
  'in-focus': 'In focus',
  paused: 'Paused',
  breather: 'Breather',
  bivouac: 'Bivouac',
};

/** The mode as the bar reports it: a status word, never a colour. */
export const statusWord = (state: GameState): string => STATUS_WORD[barMode(state)];

/**
 * A habit as the bar names it after the status word, or null for none: its
 * name and its planet's glyph, `Writing ☉`, with no second dot after `In focus ·`.
 */
function habitLabel(state: GameState, habit: string | null): string | null {
  const h = habitById(state, habit);
  return h ? `${h.name} ${PLANET_SYMBOL[h.planet]}` : null;
}

/**
 * The clock's seconds and the progress line's share, 0 to 1: a planned focus
 * session counts down and fills it (held while paused, as no time passes),
 * then in overrun counts up past the plan (`over`) with the line full; an
 * untimed one counts up and leaves it empty, and a breather runs it down. In
 * tending the clock shows the plan's length (`0:00` for untimed), or nothing
 * with no plan, and the line is empty; in the bivouac it shows nothing.
 */
export function sessionClock(state: GameState): {
  seconds: number | null;
  share: number;
  over?: true;
} {
  const { session } = state;
  if (session.mode === 'focus') {
    if (session.minutes === null) return { seconds: Math.floor(elapsedSeconds(state)), share: 0 };
    const past = pastPlanSeconds(state);
    if (past > 0) return { seconds: Math.floor(past), share: 1, over: true };
    const planned = session.minutes * 60;
    const left = remainingSeconds(state);
    return {
      seconds: left,
      share: planned > 0 ? (planned - left) / planned : 0,
    };
  }
  if (state.breather) {
    const { length, elapsed } = state.breather;
    const left = Math.max(0, length - elapsed);
    return { seconds: left, share: length > 0 ? left / length : 0 };
  }
  // The bivouac plans nothing: no session begins until the hive is founded.
  if (state.bivouac) return { seconds: null, share: 0 };
  const planned = plannedBegin(state);
  return { seconds: planned ? (planned.minutes ?? 0) * 60 : null, share: 0 };
}

export interface SessionBarProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The Begin focus sheet's choices while it is open, else null. */
  begin: Signal<BeginDraft | null>;
  /** The view on screen, when the host passes one. */
  view?: Signal<View> | undefined;
  /** Whether Begin focus has been disclosed. */
  beginFocus: boolean;
  /** The views disclosed so far, besides the hive. */
  views: { almanac: boolean; grimoire: boolean };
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

/**
 * The session bar (09-look-and-feel.md): the status word, the clock, the
 * main action and the views, with the progress line along its bottom edge.
 * It reports state; each button names the action it performs. In focus the
 * clock itself pauses and resumes. On phones the views leave the bar for a
 * strip under the ledger (the stylesheet moves them; the markup is one). The honesty
 * question takes over its centre and right until answered. With a plan set,
 * Begin focus starts the session at once and `▾` drops the sheet from the bar
 * to change it; without one, Begin focus drops the sheet. In focus the status
 * word carries the session's habit.
 */
export function SessionBar({ state, dispatch, now, begin, view, beginFocus, views }: SessionBarProps) {
  const s = state;
  const send = (type: 'pause' | 'resume' | 'endFocus' | 'endBreather' | 'takeBreather' | 'skipBreather' | 'found') => () => dispatch({ type, at: now() });
  const focus = s.session.mode === 'focus';
  // The bivouac (spec 13): Found the hive is its one action, and no session or breather begins.
  const bivouac = s.bivouac;
  // The mode, for the label alone: the plan's habit follows the status word in tending.
  const tending = !focus && !s.breather && !bivouac;
  const clock = sessionClock(s);
  const banked = breatherLength(s);
  // A banked breather asks Take or Skip first: Begin, its sheet and the views wait on the choice.
  const choosing = banked !== null && permits(s, { type: 'takeBreather' }) === true;
  const sheet = !choosing && beginFocus && isOpen(begin.value) && permits(s, { type: 'beginFocus', habit: null, minutes: null }) === true ? begin.value : null;
  const planned = tending ? plannedBegin(s) : null;
  // The habit right after the status word in every mode: the session's in focus, the plan's in tending.
  const habit = s.session.mode === 'focus' ? habitLabel(s, s.session.habit) : planned ? habitLabel(s, planned.habit) : null;
  /**
   * Begin focus: from the open sheet when both its fields are set (else it
   * closes the sheet), at once from a plan with both set, else it opens the sheet.
   */
  const beginNow = () => {
    if (sheet) {
      beginFromDraft(s, sheet, dispatch, now());
      begin.value = null;
    } else if (planned) dispatch({ type: 'beginFocus', ...planned, at: now() });
    else begin.value = reopenDraft(s, begin.value);
  };
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  const shown = view?.value ?? 'hive';
  const go = (to: View) => () => view && (view.value = to);
  const anyView = views.almanac || views.grimoire;
  return (
    <header class="session-bar" aria-label="Session" data-mode={barMode(s)}>
      {/* One row: status, clock, main action. The views follow it, in the bar on wider screens and under the ledger on phones. */}
      <div class="bar-row">
        <p class="status">
          {statusWord(s)}
          {/* On phones the habit yields before the controls. */}
          {habit && <span class="habit">{` · ${habit}`}</span>}
        </p>
        {s.honesty ? (
          // Nothing else can happen first: the question takes the centre and the right.
          <p class="honesty">
            {/* Why it asks: the plan is the session that ended, as no session begins while it is owed. */}
            <span class="why">{s.plan.length === 'untimed' ? `The tab was hidden for over ${TUNING.awayStretch / 60} min.` : 'The tab was hidden past your plan.'}</span>{' '}
            Away {Math.max(1, wholeMinutes(s.honesty.awaySeconds))} min —{' '}
            <button type="button" onClick={answer(true)}>
              Working
            </button>
            {' · '}
            <button type="button" onClick={answer(false)}>
              Not working
            </button>
          </p>
        ) : (
          <>
            {focus ? (
              // The clock is the pause control: a button naming its action, with an engraved mark beside the digits.
              <button type="button" class="clock" aria-label={s.session.paused ? 'Resume' : 'Pause'} onClick={send(s.session.paused ? 'resume' : 'pause')}>
                <ClockMark paused={s.session.paused} />
                <span role="timer">{`${clock.over ? '+' : ''}${timer(clock.seconds ?? 0)}`}</span>
              </button>
            ) : (
              <p class="clock" role="timer">
                {clock.seconds === null ? '' : timer(clock.seconds)}
              </p>
            )}
            <div class="bar-main">
              {focus ? (
                <button type="button" onClick={send('endFocus')}>
                  End
                </button>
              ) : s.breather ? (
                <button type="button" onClick={send('endBreather')}>
                  Return early
                </button>
              ) : bivouac ? (
                <button type="button" onClick={send('found')}>
                  Found the hive
                </button>
              ) : choosing ? (
                // Only the choice: take the breather now, or forfeit it.
                <>
                  <button type="button" onClick={send('takeBreather')}>
                    {`Take breather · ${wholeMinutes(banked)} min`}
                  </button>
                  <button type="button" class="quiet" title="Forfeits the banked breather" onClick={send('skipBreather')}>
                    Skip
                  </button>
                </>
              ) : (
                <>
                  {beginFocus && (
                    <span class="begin">
                      <button type="button" aria-expanded={planned ? undefined : sheet !== null} onClick={beginNow}>
                        Begin focus
                      </button>
                      {planned && (
                        <button
                          type="button"
                          class="plan-toggle"
                          aria-label="Change plan"
                          aria-expanded={sheet !== null}
                          onClick={() => (begin.value = sheet ? null : reopenDraft(s, begin.value))}
                        >
                          ▾
                        </button>
                      )}
                    </span>
                  )}
                </>
              )}
            </div>
          </>
        )}
        <div class="progress" aria-hidden="true" style={{ transform: `scaleX(${clock.share})` }} />
        {sheet && (
          <div class="sheet">
            <BeginFocusDialog state={s} draft={begin} dispatch={dispatch} now={now} />
          </div>
        )}
      </div>
      {anyView && !s.honesty && !choosing && (
        <nav class="views" aria-label="Views">
          <button type="button" aria-pressed={shown === 'hive'} onClick={go('hive')}>
            Hive
          </button>
          {views.almanac && (
            <button type="button" aria-pressed={shown === 'almanac'} onClick={go('almanac')}>
              Almanac
            </button>
          )}
          {views.grimoire && (
            // One quiet dot while any appeared entry is unseen; a reveal opens nothing.
            <button type="button" aria-pressed={shown === 'grimoire'} data-unseen={hasUnseen(s) || undefined} onClick={go('grimoire')}>
              Grimoire
            </button>
          )}
        </nav>
      )}
    </header>
  );
}
