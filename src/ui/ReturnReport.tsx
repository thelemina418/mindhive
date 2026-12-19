import { useEffect, useRef } from 'preact/hooks';
import { breatherLength, inBivouac, permits, returnReport, type Action, type GameState } from '../engine/engine';
import { wholeMinutes } from './format';

export interface ReportsProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** What may take focus inside the card. */
const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keeps focus inside `card` while the modal is open: Tab past its last
 * control comes back to its first, Shift+Tab past its first to its last.
 */
function trapTab(e: KeyboardEvent, card: HTMLElement) {
  const inside = [...card.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = inside[0];
  const last = inside[inside.length - 1];
  if (!first || !last) {
    e.preventDefault();
    return;
  }
  const at = document.activeElement;
  if (e.shiftKey && (at === first || !card.contains(at))) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && (at === last || !card.contains(at))) {
    e.preventDefault();
    first.focus();
  }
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
    <ReportModal kind={kind} label={honesty ? 'Honesty report' : 'Return report'} onDismiss={honesty ? null : dismiss}>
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
    </ReportModal>
  );
}

interface ReportModalProps {
  /** Which report the card holds: focus moves to its first control each time this changes. */
  kind: 'honesty' | 'return';
  label: string;
  /** Closes the report on Esc or a click on the scrim; null when only an answer may (the honesty report). */
  onDismiss: (() => void) | null;
  children: preact.ComponentChildren;
}

/** The scrim and the card on it: a modal dialog that holds focus while open and gives it back when closed. */
function ReportModal({ kind, label, onDismiss, children }: ReportModalProps) {
  const card = useRef<HTMLElement>(null);
  // Where focus was when the modal opened, given back when it closes (both reports answered).
  useEffect(() => {
    const was = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    return () => {
      if (was?.isConnected) was.focus();
    };
  }, []);
  // Focus the card's first control as each report opens: the honesty answers, then Tend.
  useEffect(() => {
    const el = card.current;
    (el?.querySelector<HTMLElement>(FOCUSABLE) ?? el)?.focus();
  }, [kind]);
  // Keys go through the document while the modal is open, wherever focus is: Esc dismisses (never the honesty report) and goes no further, Tab stays in the card.
  const dismiss = useRef(onDismiss);
  dismiss.current = onDismiss;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        dismiss.current?.();
      } else if (e.key === 'Tab' && card.current) trapTab(e, card.current);
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, []);
  return (
    <div
      class="report-modal"
      data-report={kind}
      // A press on the scrim keeps focus in the card.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss?.();
      }}
    >
      <section ref={card} class="report" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
        {children}
      </section>
    </div>
  );
}
