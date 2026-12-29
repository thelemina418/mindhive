/**
 * The session as the return report shows it, first under its header: a small
 * map (`ReplayMap`, #594) over the session's line, run to its end, with every
 * cell won and lost and each heart taken where it happened (`reportRun`; the
 * marks are the line's own, `SessionLine.tsx`). As the card opens the session
 * plays back: the ground changes hands, the line is inked and each mark drops
 * as it is passed, all by one clock. A mark pointed at, or focused by
 * keyboard, says what it is and when, and the map shows the ground as it was
 * then, its cell ringed. Where a shell fell in the session, `Whole hive`
 * plays that hive back from its first cell to the fall; so does the sheet
 * that confirms a swarm by hand (`HiveRun`). With reduced motion it is there whole.
 */
import { useSignal } from '@preact/signals';
import { useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import type { EndedRun, HiveReplay, Replay } from '../engine/engine';
import { span, timer, wholeMinutes } from './format';
import { ReplayMap, usePlayback } from './Replay';
import { ChangeMark, FallMark, gaps } from './SessionLine';
import { crowdedTicks, placedAt, SessionTicks, type Tick } from './SessionTicks';

const cells = (n: number, word: string): string => `${n} ${n === 1 ? 'cell' : 'cells'} ${word}`;

/** How long a session takes to play back, in milliseconds: an eighth of a second or so a minute of it, never under two seconds or over six. A whole hive takes `HIVE_PLAYS`. */
const playsFor = (seconds: number): number => Math.min(6000, Math.max(2000, (seconds / 60) * 120));
const HIVE_PLAYS = 8000;

interface PlayedProps {
  replay: Replay | null;
  what: string;
  ms: number;
  hue: string;
  seconds: number;
  ticks: readonly Tick[];
  falls: readonly number[];
  gained: number;
  lost: number;
  /** How long it was, as it is read. */
  length: string;
  reads: string;
}

function Played({ replay, what, ms, hue, seconds, ticks, falls, gained, lost, length, reads }: PlayedProps) {
  const root = useRef<HTMLDivElement>(null);
  const playback = usePlayback(ms);
  const read = useSignal<number | null>(null);
  // The line is inked by the same clock, straight on the element: nothing on it is drawn again for a frame.
  const { share } = playback;
  useLayoutEffect(() => share.subscribe((at) => root.current?.style.setProperty('--share', at.toFixed(4))), [share]);
  return (
    <div ref={root} class="session-line report-run" style={{ '--shell': hue }}>
      {replay !== null && <ReplayMap replay={replay} playback={playback} read={read} what={what} />}
      <span class="rule" style={{ '--run': '1', '--gaps': String(Math.max(1, gaps(seconds / 60))) }}>
        <span class="meter" role="img" aria-label={reads}>
          <span class="run" />
        </span>
        <SessionTicks ticks={ticks} over={seconds} tickAt={read} />
        {falls.map((at) => (
          <span key={at} class="fall" style={placedAt(at / seconds)}>
            <FallMark />
          </span>
        ))}
      </span>
      <span class="changes" aria-hidden="true">
        <span class="change" data-change="won">
          <ChangeMark won />
          <span class="value">{gained}</span> gained
        </span>
        <span class="change" data-change="lost">
          <ChangeMark won={false} />
          <span class="value">{lost}</span> lost
        </span>
      </span>
      <span class="length" aria-hidden="true">
        {length}
      </span>
    </div>
  );
}

/** A whole hive, played back. Its changes are too many for a mark each, so one stands for all in its place on the line, the taller the more (`crowdedTicks`). */
export function HiveRun({ hive, hue }: { hive: HiveReplay; hue: string }) {
  const { seconds, played, gained, lost, fell } = hive;
  const ticks = useMemo(() => crowdedTicks(hive.stretches.flatMap((t) => t.changes), seconds), [hive, seconds]);
  const reads = [span(played), cells(gained, 'gained'), cells(lost, 'lost'), ...(fell === null ? [] : ['ends with the heart taken'])].join(' · ');
  return <Played replay={hive} what="the hive" ms={HIVE_PLAYS} hue={hue} seconds={seconds} ticks={ticks} falls={fell === null ? [] : [fell]} gained={gained} lost={lost} length={span(played)} reads={reads} />;
}

export function ReportRun({ run, hue, replay = null, hive = null, hiveHue = hue }: { run: EndedRun; hue: string; replay?: Replay | null; hive?: HiveReplay | null; hiveHue?: string | undefined }) {
  const [whole, setWhole] = useState(false);
  const { seconds, ticks, falls, gained, lost } = run;
  const reads = [`${wholeMinutes(seconds)} min`, cells(gained, 'gained'), cells(lost, 'lost'), ...falls.map((at) => `heart taken at ${timer(Math.floor(at))}`)].join(' · ');
  return (
    <>
      {whole && hive !== null ? (
        <HiveRun key="hive" hive={hive} hue={hiveHue} />
      ) : (
        <Played key="session" replay={replay} what="the session" ms={replay === null ? 1000 : playsFor(seconds)} hue={hue} seconds={seconds} ticks={ticks} falls={falls} gained={gained} lost={lost} length={timer(Math.floor(seconds))} reads={reads} />
      )}
      {hive !== null && (
        <span class="choice replay-choice" role="group" aria-label="Play back">
          {[false, true].map((on) => (
            <button key={String(on)} type="button" aria-pressed={whole === on} onClick={() => setWhole(on)}>
              {on ? 'Whole hive' : 'This session'}
            </button>
          ))}
        </span>
      )}
    </>
  );
}
