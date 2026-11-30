import type { Signal } from '@preact/signals';
import { breatherLength, hasUnseen, remainingSeconds, type Action, type GameState } from '../engine/engine';
import { BeginFocusDialog, openDraft, type BeginDraft } from './BeginFocusDialog';
import { wholeMinutes } from './format';
import type { View } from './App';

/** The focus countdown as `M:SS`, rounded up to the whole second; minutes run past 60. */
export function timer(seconds: number): string {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The mode as the bar knows it: the key the stylesheet reads as `data-mode`. */
type BarMode = 'tending' | 'in-focus' | 'paused' | 'breather';

function barMode(state: GameState): BarMode {
  const { session } = state;
  if (session.mode === 'focus') return session.paused ? 'paused' : 'in-focus';
  return state.breather ? 'breather' : 'tending';
}

const STATUS_WORD: Record<BarMode, string> = {
  tending: 'Tending',
  'in-focus': 'In focus',
  paused: 'Paused',
  breather: 'Breather',
};

/** The mode as the bar reports it: a status word, never a colour. */
export const statusWord = (state: GameState): string => STATUS_WORD[barMode(state)];

/**
 * The clock's seconds left and the progress line's share, 0 to 1: a planned
 * focus session fills it (held while paused, as no time passes), a breather runs
 * it down, and tending leaves it empty with no clock.
 */
export function sessionClock(state: GameState): {
  seconds: number | null;
  share: number;
} {
  const { session } = state;
  if (session.mode === 'focus') {
    const planned = session.minutes === null ? 0 : session.minutes * 60;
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
  return { seconds: null, share: 0 };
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
 * question takes over its centre and right until answered. Begin focus drops
 * its sheet from the bar.
 */
export function SessionBar({ state, dispatch, now, begin, view, beginFocus, views }: SessionBarProps) {
  const s = state;
  const send = (type: 'pause' | 'resume' | 'endFocus' | 'endBreather' | 'takeBreather') => () => dispatch({ type, at: now() });
  const focus = s.session.mode === 'focus';
  const tending = !focus && !s.breather;
  const clock = sessionClock(s);
  const banked = breatherLength(s);
  const sheet = tending && !s.honesty && beginFocus ? begin.value : null;
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  const shown = view?.value ?? 'hive';
  const go = (to: View) => () => view && (view.value = to);
  const anyView = views.almanac || views.grimoire;
  return (
    <header class="session-bar" aria-label="Session" data-mode={barMode(s)}>
      {/* One row: status, clock, main action. The views follow it, in the bar on wider screens and under the ledger on phones. */}
      <div class="bar-row">
        <p class="status">{statusWord(s)}</p>
        {s.honesty ? (
          // Nothing else can happen first: the question takes the centre and the right.
          <p class="honesty">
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
                <span role="timer">{timer(clock.seconds ?? 0)}</span>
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
              ) : (
                <>
                  {beginFocus && (
                    <button type="button" aria-expanded={sheet !== null} onClick={() => (begin.value = sheet ? null : openDraft(s))}>
                      Begin focus
                    </button>
                  )}
                  {banked !== null && (
                    <button type="button" onClick={send('takeBreather')}>
                      {`Take breather · ${wholeMinutes(banked)} min`}
                    </button>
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
      {anyView && !s.honesty && (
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
