import { fmt } from '../engine/num';
import { PLANET_SYMBOL, type SessionReport } from '../engine/engine';

/** Whole minutes for display. */
const minutes = (seconds: number) => Math.round(seconds / 60);

/**
 * The end-of-session summary (spec 03): one line of what the session made, in
 * credited minutes only, then the breather it banked, if any. No paragraphs.
 * The `· Conquest +N%` segment arrives with spec 04.
 */
export function SessionSummary({ report, onContinue }: { report: SessionReport; onContinue: () => void }) {
  return (
    <div class="summary">
      <p>{`+${fmt(report.honey)} honey · ${PLANET_SYMBOL[report.planet]} +${minutes(report.credited)} min`}</p>
      {report.breather !== null && <p>{`Breather banked · ${minutes(report.breather)} min`}</p>}
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </div>
  );
}
