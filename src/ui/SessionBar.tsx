import type { Signal } from '@preact/signals';
import { breatherLength, hasUnseen, remainingSeconds, type Action, type GameState } from '../engine/engine';
import { BeginFlowDialog, openDraft, type BeginDraft } from './BeginFlowDialog';
import { wholeMinutes } from './format';
import type { View } from './App';

/** The flow countdown as `M:SS`, rounded up to the whole second; minutes run past 60. */
export function timer(seconds: number): string {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** The mode as the bar knows it: the key the stylesheet reads as `data-mode`. */
type BarMode = 'tending' | 'in-flow' | 'paused' | 'breather';

function barMode(state: GameState): BarMode {
  const { session } = state;
  if (session.mode === 'flow') return session.paused ? 'paused' : 'in-flow';
  return state.breather ? 'breather' : 'tending';
}

const STATUS_WORD: Record<BarMode, string> = { tending: 'Tending', 'in-flow': 'In flow', paused: 'Paused', breather: 'Breather' };

/** The mode as the bar reports it: a status word, never a colour. */
export const statusWord = (state: GameState): string => STATUS_WORD[barMode(state)];

/**
 * The clock's seconds left and the progress line's share, 0 to 1: a planned
 * flow session fills it (held while paused, as no time passes), a breather runs
 * it down, and tending leaves it empty with no clock.
 */
export function sessionClock(state: GameState): {
  seconds: number | null;
  share: number;
} {
  const { session } = state;
  if (session.mode === 'flow') {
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
  /** The Begin flow sheet's choices while it is open, else null. */
  begin: Signal<BeginDraft | null>;
  /** The view on screen, when the host passes one. */
  view?: Signal<View> | undefined;
  /** Whether Begin flow has been disclosed. */
  beginFlow: boolean;
  /** The views disclosed so far, besides the hive. */
  views: { almanac: boolean; grimoire: boolean };
}

/**
 * The session bar (09-look-and-feel.md): the status word, the clock, the
 * main action and the views, with the progress line along its bottom edge.
 * It reports state; each button names the action it performs. The honesty
 * question takes over its centre and right until answered. Begin flow drops
 * its sheet from the bar.
 */
export function SessionBar({ state, dispatch, now, begin, view, beginFlow, views }: SessionBarProps) {
  const s = state;
  const send = (type: 'pause' | 'resume' | 'endFlow' | 'endBreather' | 'takeBreather') => () => dispatch({ type, at: now() });
  const flow = s.session.mode === 'flow';
  const tending = !flow && !s.breather;
  const clock = sessionClock(s);
  const banked = breatherLength(s);
  const sheet = tending && !s.honesty && beginFlow ? begin.value : null;
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  const shown = view?.value ?? 'hive';
  const go = (to: View) => () => view && (view.value = to);
  const anyView = views.almanac || views.grimoire;
  return (
    <header class="session-bar" aria-label="Session" data-mode={barMode(s)}>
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
          <p class="clock" role="timer">
            {clock.seconds === null ? '' : timer(clock.seconds)}
          </p>
          {flow && (
            // Pause, and the views after the main action, move to a second row on phones.
            <button type="button" class="pause" onClick={send(s.session.paused ? 'resume' : 'pause')}>
              {s.session.paused ? 'Resume' : 'Pause'}
            </button>
          )}
          <div class="bar-main">
            {flow ? (
              <button type="button" onClick={send('endFlow')}>
                End
              </button>
            ) : s.breather ? (
              <button type="button" onClick={send('endBreather')}>
                Return early
              </button>
            ) : (
              <>
                {beginFlow && (
                  <button type="button" aria-expanded={sheet !== null} onClick={() => (begin.value = sheet ? null : openDraft(s))}>
                    Begin flow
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
          {anyView && (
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
        </>
      )}
      <div class="progress" aria-hidden="true" style={{ transform: `scaleX(${clock.share})` }} />
      {sheet && (
        <div class="sheet">
          <BeginFlowDialog state={s} draft={begin} dispatch={dispatch} now={now} />
        </div>
      )}
    </header>
  );
}
