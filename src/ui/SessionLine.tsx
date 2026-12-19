/**
 * The session's line (ADR 0024; dance-floor.md, The hive screen; #370): a
 * ruled line along the map's foot, ticked off in minutes, that fills over the
 * session's length. It is always there, at one size: in tending it is empty
 * and ticked for the plan; in a focus session it fills to the plan and stays
 * full through overrun, its length's caption saying `overrun`; an untimed
 * session has no length to fill, so it stays empty and says `untimed`; in a
 * breather it fills over the breather's length. It reads, and takes no
 * press: the clock is the session's control.
 */
import { pastPlanSeconds, plannedBegin, sessionRun, type GameState } from '../engine/engine';
import { wholeMinutes } from './format';

/** The minutes between two ticks, for a length of `minutes`: the first of these steps that leaves at most 24 gaps. */
const STEPS = [1, 5, 10, 15, 30, 60];
const gaps = (minutes: number): number => minutes / (STEPS.find((step) => minutes / step <= 24) ?? 60);

/** The length the line is ruled for, in minutes: the session's, the breather's, or in tending the plan's; null for untimed or none. */
function ruledFor(s: GameState): number | null {
  if (s.session.mode === 'focus') return s.session.minutes;
  if (s.session.mode === 'breather') return s.breather ? s.breather.length / 60 : null;
  return plannedBegin(s)?.minutes ?? null;
}

export function SessionLine({ state: s }: { state: GameState }) {
  const mode = s.session.mode;
  const run = sessionRun(s);
  const minutes = ruledFor(s);
  const overrun = pastPlanSeconds(s) > 0;
  const untimed = mode === 'focus' ? s.session.minutes === null : mode === 'tending' && plannedBegin(s)?.minutes === null;
  const length = overrun ? 'overrun' : minutes !== null ? `${wholeMinutes(minutes * 60)} min` : untimed ? 'untimed' : '';
  const name = mode === 'breather' ? 'Breather' : 'Session';
  const percent = Math.round((run ?? 0) * 100);
  return (
    <div
      class="session-line"
      data-mode={mode}
      data-overrun={overrun || undefined}
      role="progressbar"
      aria-label={name}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={run === null && mode !== 'tending' ? undefined : percent}
      aria-valuetext={[run === null ? null : `${percent}%`, length || null].filter(Boolean).join(' · ') || undefined}
    >
      <span class="name">{name}</span>
      <span class="rule" style={{ '--run': String(run ?? 0), '--gaps': minutes === null ? undefined : String(Math.max(1, gaps(minutes))) }}>
        <span class="run" />
      </span>
      <span class="length">{length}</span>
    </div>
  );
}
