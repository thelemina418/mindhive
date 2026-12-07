import { permits, returnReport, type Action, type GameState } from '../engine/engine';
import { wholeMinutes } from './format';

export interface ReportsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The end of a session (spec 03): the honesty report while away time is
 * held (`Away 14 min · Working · Not working`), then the return report,
 * `returnReport(state)` drawn line by line as readouts (`name · number ·
 * effect`), with `Tend` to close it. The map beneath already shows the hive
 * as it now stands. Nothing while neither is owed.
 */
export function Reports({ state: s, dispatch, now }: ReportsProps) {
  if (s.honesty) {
    const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
    return (
      <section class="report" aria-label="Honesty report">
        <p class="honesty">
          {`Away ${Math.max(1, wholeMinutes(s.honesty.seconds))} min · `}
          <button type="button" onClick={answer(true)}>
            Working
          </button>
          {' · '}
          <button type="button" onClick={answer(false)}>
            Not working
          </button>
        </p>
      </section>
    );
  }
  const lines = returnReport(s);
  if (lines.length === 0) return null;
  return (
    <section class="report" aria-label="Return report">
      {lines.map((l) => (
        <p key={`${l.kind} ${l.name}`} class="report-line" data-kind={l.kind}>
          <span class="name">{l.name}</span>
          {l.value !== null && (
            <>
              {' · '}
              <span class="value">{l.value}</span>
            </>
          )}
          {l.detail !== null && (
            <>
              {' · '}
              <span class="effect">{l.detail}</span>
            </>
          )}
        </p>
      ))}
      <div class="report-actions">
        <button type="button" disabled={permits(s, { type: 'dismiss' }) !== true} onClick={() => dispatch({ type: 'dismiss', at: now() })}>
          Tend
        </button>
      </div>
    </section>
  );
}
