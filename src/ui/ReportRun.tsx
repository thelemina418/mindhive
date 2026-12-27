/**
 * The session as the return report shows it, first under its header: the
 * session's line run to its end, with every cell won and lost and each heart
 * taken where it happened (`reportRun`; the marks are the line's own,
 * `SessionLine.tsx`). As the card opens, the run is inked from its start and
 * each mark drops as it is passed, so the session plays back in a second;
 * with reduced motion it is there whole. A mark pointed at, or focused by
 * keyboard, says what it is and when. It rings no cell: the map is behind
 * the card's scrim.
 */
import type { EndedRun } from '../engine/engine';
import { timer, wholeMinutes } from './format';
import { ChangeMark, FallMark, gaps } from './SessionLine';
import { placedAt, SessionTicks } from './SessionTicks';

const cells = (n: number, word: string): string => `${n} ${n === 1 ? 'cell' : 'cells'} ${word}`;

export function ReportRun({ run, hue }: { run: EndedRun; hue: string }) {
  const { seconds, ticks, falls, gained, lost } = run;
  const reads = [`${wholeMinutes(seconds)} min`, cells(gained, 'gained'), cells(lost, 'lost'), ...falls.map((at) => `heart taken at ${timer(Math.floor(at))}`)].join(' · ');
  return (
    <div class="session-line report-run" style={{ '--shell': hue }}>
      <span class="rule" style={{ '--run': '1', '--gaps': String(Math.max(1, gaps(seconds / 60))) }}>
        <span class="meter" role="img" aria-label={reads}>
          <span class="run" />
        </span>
        <SessionTicks ticks={ticks} over={seconds} />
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
        {timer(Math.floor(seconds))}
      </span>
    </div>
  );
}
