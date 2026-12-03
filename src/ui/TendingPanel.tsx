import { isBreather, permits, stoneMadeBy, type GameState } from '../engine/engine';
import { BreatherSummary, SessionSummary } from './SessionSummary';

/**
 * The report banner across the top of the map (spec 13): the last session's
 * or breather's summary, shown while the engine would dismiss it: in tending
 * once the honesty question is answered. It stands, with no timer, until × dismisses it or the next focus
 * session or breather begins; the Almanac's history keeps it after.
 */
export function ReportBanner({ state, onDismiss }: { state: GameState; onDismiss: () => void }) {
  const { report } = state;
  if (!report || permits(state, { type: 'dismiss' }) !== true) return null;
  return (
    <section class="report-banner" aria-label="Last session">
      {isBreather(report) ? <BreatherSummary result={report} made={stoneMadeBy(state, report.stone)} /> : <SessionSummary report={report} made={stoneMadeBy(state, report.stone)} />}
      <button type="button" class="dismiss" aria-label="Dismiss" onClick={onDismiss}>
        ×
      </button>
    </section>
  );
}
