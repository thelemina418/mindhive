import { apply, fallen, permits, returnReport, type Action, type GameState } from '../engine/engine';
import { wholeMinutes } from './format';
import { Modal } from './Modal';

export interface ReportsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The end of a session (spec 03; #324): a modal over the whole screen, the
 * card centred on a dimming scrim. First the honesty report while away time
 * is held (`Away 14 min · Working · Not working`), which only an answer
 * closes; then the return report, `returnReport(state)` drawn line by line as
 * readouts (`name · number · effect`), set as the panel sets a row: the name
 * at the left, the numbers at the right (#370). `Tend`, Esc or a click on the
 * scrim dismisses it. A report whose session saw the shell fall leads with
 * the fall and offers `Swarm` first, which closes it and swarms, as the
 * tending panel's Swarm does, and `Keep tending` second, in `Tend`'s place
 * (#400). A breather banked is read in its line and taken from the strip:
 * the report no longer offers it, as that would skip the tending the report
 * opens onto (#400, replacing #386's offer). The same modal on every view. Focus moves into the card as
 * each opens and goes back where it was once both are closed. The map
 * beneath already shows the hive as it now stands. Nothing while neither is
 * owed.
 */
export function Reports({ state: s, dispatch, now }: ReportsProps) {
  const honesty = s.honesty !== null;
  const lines = honesty ? [] : returnReport(s);
  const kind = honesty ? 'honesty' : lines.length > 0 ? 'return' : null;
  if (kind === null) return null;
  const dismiss = () => {
    if (permits(s, { type: 'dismiss' }) === true) dispatch({ type: 'dismiss', at: now() });
  };
  // The session saw the shell fall (its report leads with it): Swarm is offered, while the engine would swarm once the report is closed.
  const swarms = !honesty && lines[0]?.kind === 'falls' && fallen(s) && permits(apply(s, { type: 'dismiss', at: now() }), { type: 'swarm' }) === true;
  /** Closes the report and swarms, as the tending panel's Swarm does: from a fallen shell, at once. */
  const swarm = () => {
    if (permits(s, { type: 'dismiss' }) !== true) return;
    dispatch({ type: 'dismiss', at: now() });
    dispatch({ type: 'swarm', at: now() });
  };
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  return (
    <Modal class="report-modal" card="report" data={{ 'data-report': kind }} kind={kind} label={honesty ? 'Honesty report' : 'Return report'} onDismiss={honesty ? null : dismiss}>
      {s.honesty ? (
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
      ) : (
        <>
          {lines.map((l) => (
            <p key={`${l.kind} ${l.name}`} class="report-line" data-kind={l.kind}>
              <span class="name">{l.name}</span>
              {(l.value !== null || l.detail !== null) && (
                <>
                  <span class="sep"> · </span>
                  <span class="reading">
                    {l.value !== null && <span class="value">{l.value}</span>}
                    {l.value !== null && l.detail !== null && ' · '}
                    {l.detail !== null && <span class="effect">{l.detail}</span>}
                  </span>
                </>
              )}
            </p>
          ))}
          <div class="report-actions">
            {swarms ? (
              <>
                {/* The fall leads the report, and Swarm is offered first (#400). */}
                <button type="button" class="primary" disabled={permits(s, { type: 'dismiss' }) !== true} onClick={swarm}>
                  Swarm
                </button>
                <button type="button" disabled={permits(s, { type: 'dismiss' }) !== true} onClick={dismiss}>
                  Keep tending
                </button>
              </>
            ) : (
              <button type="button" disabled={permits(s, { type: 'dismiss' }) !== true} onClick={dismiss}>
                Tend
              </button>
            )}
          </div>
        </>
      )}
    </Modal>
  );
}
