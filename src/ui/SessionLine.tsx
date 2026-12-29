/**
 * The session's line (ADR 0024; DESIGN.md, the hive screen; #370): a
 * ruled line along the map's foot, ticked off in minutes, that fills over the
 * session's length. It is always there, at one size: in tending it is empty
 * and ticked for the plan; in a focus session it fills to the plan and stays
 * full through overrun, its length's caption saying `overrun`; an untimed
 * session has no length to fill, so it stays empty and says `untimed`; in a
 * breather it fills over the breather's length. It reads, and takes no
 * press: the clock is the session's control.
 * Each cell that changes hands while the session runs drops a tick on it
 * where the run then stood (ADR 0025, Won and lost; `sessionTicks`, read from
 * the save, so a reload keeps them): a cell
 * won an upright bar in honey above the line, a cell lost a wedge in the shell's hue
 * hanging below it, so side is read from place and shape as well as colour.
 * A tick that keeps its cell points to it (`SessionTicks`, #400): pointed
 * at, focused or tapped, its cell is ringed on the map (`tickCell`).
 * Under the line, from its left end, the session's cells gained and lost,
 * each beside the mark its ticks are drawn with, so the count is the ticks'
 * legend too; in tending the row is kept, empty (#400). The line itself is
 * the progress bar (`.meter`), and its spoken value counts them. `Named` is the line under the map
 * that names a deposit, a demon or a heart taken or lost, for about four
 * seconds, with the same mark; it is announced politely. Once the shell's
 * heart is taken it holds `<Shell>’s heart is taken` until the swarm, and
 * the session's line marks the moment of the fall with the heart's own mark,
 * a ring round a dot, on the line where the run then stood (`sessionFall`; #400).
 */
import { isBanished, fallen, pastPlanSeconds, plannedBegin, sessionCells, sessionFall, sessionRun, sessionTicks, shellOf, type GameState } from '../engine/engine';
import { wholeMinutes } from './format';
import { inSession } from './MarkRow';
import { ruledSeconds, type Named as NamedChange } from './happenings';
import { lookOf } from './sigils';
import { ChangeMark, placedAt, SessionTicks } from './SessionTicks';
import type { Signal } from '@preact/signals';

export { ChangeMark };

const count = (n: number, word: string): string => `${n} ${n === 1 ? 'cell' : 'cells'} ${word}`;

/**
 * The line that names a change worth naming (`Took a deposit ×8`): in the
 * band under the map, beside the Inspector, never over it. Always there, so
 * a screen reader hears what it comes to hold; empty, it draws nothing and
 * takes no room.
 */
export function Named({ state, named, onCrossroads }: { state: GameState; named: NamedChange | null; onCrossroads?: () => void }) {
  const shell = shellOf(state);
  // Once the shell's heart is taken the line holds the fall, not a change: nothing more plays until the swarm (#400).
  const fell = fallen(state);
  return (
    <p class="named" role="status" aria-live="polite" data-named={fell ? 'fallen' : named ? (named.won ? 'won' : 'lost') : undefined} style={{ '--shell': lookOf(shell).hue }}>
      {fell ? (
        <span key={`fell ${shell.id}`} class="named-line">
          <FallMark />
          <span class="phrase">{isBanished(shell)}</span>
          {/* The swarm is at the crossroads, and by hand (#577). */}
          {!inSession(state) && (
            <button type="button" onClick={onCrossroads}>
              To the crossroads
            </button>
          )}
        </span>
      ) : (
        named && (
          <span key={named.id} class="named-line">
            <ChangeMark won={named.won} />
            {named.text}
          </span>
        )
      )}
    </p>
  );
}

/** The mark of the fall, 10 by 10: the heart's own, a ring round a dot, in ink on honey. The session's line and the held line under the map draw the same. */
export function FallMark() {
  return (
    <svg class="fall-mark" viewBox="0 0 10 10" width="10" height="10" aria-hidden="true">
      <circle class="ring" cx="5" cy="5" r="4.2" />
      <circle class="dot" cx="5" cy="5" r="1.3" />
    </svg>
  );
}

/** The minutes between two ticks, for a length of `minutes`: the first of these steps that leaves at most 24 gaps. */
const STEPS = [1, 5, 10, 15, 30, 60];
export const gaps = (minutes: number): number => minutes / (STEPS.find((step) => minutes / step <= 24) ?? 60);

/** The length the line is ruled for, in minutes: the session's, the breather's, or in tending the plan's; null for untimed or none. */
function ruledFor(s: GameState): number | null {
  if (s.session.mode === 'focus') return s.session.minutes;
  if (s.session.mode === 'breather') return s.breather ? s.breather.length / 60 : null;
  return plannedBegin(s)?.minutes ?? null;
}

export function SessionLine({ state: s, tickCell }: { state: GameState; tickCell?: Signal<string | null> }) {
  const ticks = sessionTicks(s);
  const mode = s.session.mode;
  const run = sessionRun(s);
  const minutes = ruledFor(s);
  const overrun = pastPlanSeconds(s) > 0;
  const untimed = mode === 'focus' ? s.session.minutes === null : mode === 'tending' && plannedBegin(s)?.minutes === null;
  const length = overrun ? 'overrun' : minutes !== null ? `${wholeMinutes(minutes * 60)} min` : untimed ? 'untimed' : '';
  const name = mode === 'breather' ? 'Breather' : 'Session';
  const percent = Math.round((run ?? 0) * 100);
  const { gained: won, lost } = sessionCells(s);
  const running = mode !== 'tending';
  const over = ruledSeconds(s);
  const fell = sessionFall(s);
  return (
    <div class="session-line" data-mode={mode} data-overrun={overrun || undefined} style={{ '--shell': lookOf(shellOf(s)).hue }}>
      <span class="name" aria-hidden="true">
        {name}
      </span>
      <span class="rule" style={{ '--run': String(run ?? 0), '--gaps': minutes === null ? undefined : String(Math.max(1, gaps(minutes))) }}>
        <span
          class="meter"
          role="progressbar"
          aria-label={name}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={run === null && mode !== 'tending' ? undefined : percent}
          aria-valuetext={[run === null ? null : `${percent}%`, length || null, won > 0 ? count(won, 'won') : null, lost > 0 ? count(lost, 'lost') : null, fell === null ? null : `heart taken ${Math.max(1, Math.ceil(fell / 60))} min in`].filter(Boolean).join(' · ') || undefined}
        >
          <span class="run" />
        </span>
        <SessionTicks ticks={ticks} over={over} tickCell={tickCell} />
        {fell !== null && (
          <span class="fall" style={placedAt(fell / over)}>
            <FallMark />
          </span>
        )}
      </span>
      <span class="length" aria-hidden="true">
        {length}
      </span>
      <span class="changes" aria-hidden="true">
        {running && (
          <>
            <span class="change" data-change="won">
              <ChangeMark won />
              <span class="value">{won}</span> gained
            </span>
            <span class="change" data-change="lost">
              <ChangeMark won={false} />
              <span class="value">{lost}</span> lost
            </span>
          </>
        )}
      </span>
    </div>
  );
}
