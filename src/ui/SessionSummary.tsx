import { fmt } from '../engine/num';
import { PLANET_SYMBOL, type BreatherEntry, type SessionReport } from '../engine/engine';
import { wholeMinutes } from './format';

/**
 * The end-of-session summary (spec 03): one line of what the session made, in
 * credited minutes only, then the breather it banked, if any. No paragraphs,
 * and no prompt: it is shown in tending beside the usual controls, and gives
 * way when the next flow session or breather begins. The `· Conquest +N%`
 * segment arrives with spec 04.
 */
export function SessionSummary({ report }: { report: SessionReport }) {
  return (
    <div class="summary">
      <p>{`+${fmt(report.honey)} honey · ${PLANET_SYMBOL[report.planet]} +${wholeMinutes(report.credited)} min`}</p>
      {report.breather !== null && <p>{`Breather banked · ${wholeMinutes(report.breather)} min`}</p>}
    </div>
  );
}

/** A finished breather's result (spec 03): what it made and the Tide it released, in one line, shown in tending like the summary. */
export function BreatherSummary({ result }: { result: BreatherEntry }) {
  return (
    <div class="summary">
      <p>{`Breather complete · +${fmt(result.honey)} honey · Tide released ${fmt(result.released)}`}</p>
    </div>
  );
}
