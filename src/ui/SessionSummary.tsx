import { fmt } from '../engine/num';
import { PLANET_SYMBOL, type BreatherEntry, type SessionReport } from '../engine/engine';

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

/** A finished breather's result (spec 03): what it made and the Tide it released, in one line. */
export function BreatherSummary({ result, onContinue }: { result: BreatherEntry; onContinue: () => void }) {
  return (
    <div class="summary">
      <p>{`Breather complete · +${fmt(result.honey)} honey · Tide released ${fmt(result.released)}`}</p>
      <button type="button" onClick={onContinue}>
        Continue
      </button>
    </div>
  );
}
