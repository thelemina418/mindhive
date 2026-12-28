/**
 * A session, or a hive's whole life, played back (#594) on a small map of
 * plain cells: the hive's in honey, the shell's in its hue, nothing drawn on
 * them. Beside it runs a clock (`usePlayback`), a share from 0 to 1 that the
 * line under the map is inked by too (`ReportRun.tsx`), so the two keep time.
 * Pressing the map plays it again. With reduced motion it stands at its end,
 * and plays only when pressed. The clock counts the frames drawn, so a
 * report that opens in a tab out of sight plays once it is looked at.
 */
import { useSignal, type ReadonlySignal, type Signal } from '@preact/signals';
import { useEffect, useMemo, useState } from 'preact/hooks';
import { heldAt, mapCells, shellById, stretchAt, type Replay, type ShellId } from '../engine/engine';
import { centre, R } from './geometry';
import { still } from './mapNavigation';
import { lookOf } from './sigils';

/** The longest a frame counts for, in milliseconds: a tab out of sight draws none. */
const FRAME = 100;

export interface Playback {
  /** How far it has played, from 0 to 1. */
  readonly share: ReadonlySignal<number>;
  readonly again: () => void;
}

/** A clock that runs once from 0 to 1 over `ms` as it is drawn, and again when asked. */
export function usePlayback(ms: number): Playback {
  const [runs, setRuns] = useState(0);
  const share = useSignal(still() ? 1 : 0);
  useEffect(() => {
    if (runs === 0 && still()) return;
    let [last, played] = [performance.now(), 0];
    const frame = (now: number) => {
      played += Math.min(FRAME, Math.max(0, now - last));
      last = now;
      share.value = Math.min(1, played / ms);
      if (played < ms) id = requestAnimationFrame(frame);
    };
    share.value = 0;
    let id = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(id);
  }, [runs, ms]);
  return { share, again: () => setRuns((n) => n + 1) };
}

/** A cell's outline round its centre. */
const X = (R * Math.sqrt(3)) / 2;
const CELL = `M0,${-R}L${X.toFixed(2)},${-R / 2}V${R / 2}L0,${R}L${(-X).toFixed(2)},${R / 2}V${-R / 2}Z`;

/** Where each cell of a shell lies, and the box round them all. */
function ground(id: ShellId) {
  const cells = mapCells(shellById(id)).map((p) => ({ key: p.key, ...centre(p) }));
  const [xs, ys] = [cells.map((c) => c.x), cells.map((c) => c.y)];
  const [left, top] = [Math.min(...xs) - X, Math.min(...ys) - R];
  return { cells, box: [left, top, Math.max(...xs) + X - left, Math.max(...ys) + R - top].map((n) => n.toFixed(1)).join(' ') };
}

export interface ReplayMapProps {
  replay: Replay;
  playback: Playback;
  /** The change pointed at on the line, in seconds from the start: the ground is read as it was then. */
  read: Signal<number | null>;
  /** What it plays back, for a screen reader: `the session`. */
  what: string;
}

export function ReplayMap({ replay, playback: { share, again }, read, what }: ReplayMapProps) {
  const at = read.value ?? share.value * replay.seconds;
  const playing = stretchAt(replay, at);
  const { cells, box } = useMemo(() => ground(playing.shell), [playing.shell]);
  const held = heldAt(playing, at);
  // The cell the change pointed at was of, ringed.
  const ringed = read.value === null ? undefined : playing.changes.find((c) => c.at === at)?.cell;
  return (
    <button type="button" class="replay" aria-label={`Play ${what} again`} data-shell={playing.shell} data-ended={share.value === 1 || undefined} style={{ '--shell': lookOf(shellById(playing.shell)).hue }} onClick={again}>
      <svg viewBox={box} aria-hidden="true">
        {cells.map((c) => (
          <path key={c.key} d={CELL} transform={`translate(${c.x.toFixed(1)} ${c.y.toFixed(1)})`} data-held={held.has(c.key) || undefined} data-ringed={c.key === ringed || undefined} />
        ))}
      </svg>
      <svg class="play-sign" viewBox="0 0 12 12" aria-hidden="true">
        <path d="M2.5,1.5 L10,6 L2.5,10.5Z" />
      </svg>
    </button>
  );
}
