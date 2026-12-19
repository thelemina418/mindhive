import { breatherLength, inBivouac, permits, returnReport, type Action, type GameState } from '../engine/engine';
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
 * scrim dismisses it. A report that banks a breather offers `Take breather ·
 * 10 min` first, which closes it and takes the breather, and `Keep tending`
 * second, in `Tend`'s place (ADR 0025, The breather; #386). The same modal on every view. Focus moves into the card as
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
  // The breather the report banked, while it may be taken once the report is closed: not in the bivouac.
  const banked = !honesty && !inBivouac(s) && lines.some((l) => l.kind === 'banked') ? breatherLength(s) : null;
  /** Closes the report and takes the breather it banked. */
  const breathe = () => {
    if (permits(s, { type: 'dismiss' }) !== true) return;
    dispatch({ type: 'dismiss', at: now() });
    dispatch({ type: 'takeBreather', at: now() });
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
            {banked !== null ? (
              <>
                {/* The breather this session banked is offered first (ADR 0025, The breather). */}
                <button type="button" class="primary" disabled={permits(s, { type: 'dismiss' }) !== true} onClick={breathe}>
                  {`Take breather · ${wholeMinutes(banked)} min`}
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
