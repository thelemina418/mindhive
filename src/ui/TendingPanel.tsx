import type { Signal } from '@preact/signals';
import { isBreather, stoneMadeBy, type GameState } from '../engine/engine';
import { BreatherSummary, SessionSummary } from './SessionSummary';

/** The tending panel's tabs, in the order they stand, each with its name on the strip. */
const TABS = [
  ['zodiac', 'Zodiac'],
  ['queen', 'Queen'],
] as const;

/** One of the tending panel's tabs. */
export type PanelTab = (typeof TABS)[number][0];

const TAB_NAMES = Object.fromEntries(TABS) as Record<PanelTab, string>;

/** The tabs the game has disclosed, in order: the Zodiac always (spec 10), the Queen row from the first swarm. */
export function panelTabs(shows: ReadonlySet<string>): PanelTab[] {
  return TABS.map(([t]) => t).filter((t) => t === 'zodiac' || shows.has(t));
}

/** The tab on show: the one chosen if it is disclosed, else the Zodiac. */
export const openTab = (tabs: readonly PanelTab[], chosen: PanelTab | undefined): PanelTab => (chosen && tabs.includes(chosen) ? chosen : 'zodiac');

/**
 * The tab strip, once there is more than one tab to choose: one engraved
 * label per tab, the open one selected. On phones it scrolls sideways.
 */
export function TabStrip({ tabs, open, tab }: { tabs: readonly PanelTab[]; open: PanelTab; tab?: Signal<PanelTab> | undefined }) {
  if (tabs.length < 2) return null;
  return (
    <div class="tabs" role="tablist" aria-label="Tending">
      {tabs.map((t) => (
        <button key={t} type="button" role="tab" id={`tab-${t}`} aria-selected={t === open} aria-controls="tab-panel" onClick={() => tab && (tab.value = t)}>
          {TAB_NAMES[t]}
        </button>
      ))}
    </div>
  );
}

/**
 * The report banner across the top of the map (spec 13): the last session's
 * or breather's summary, shown in tending once the honesty question is
 * answered. It stands, with no timer, until × dismisses it or the next focus
 * session or breather begins; the Almanac's history keeps it after.
 */
export function ReportBanner({ state, onDismiss }: { state: GameState; onDismiss: () => void }) {
  const { report } = state;
  if (state.session.mode !== 'tending' || !report || state.honesty) return null;
  return (
    <section class="report-banner" aria-label="Last session">
      {isBreather(report) ? <BreatherSummary result={report} made={stoneMadeBy(state, report.stone)} /> : <SessionSummary report={report} made={stoneMadeBy(state, report.stone)} />}
      <button type="button" class="dismiss" aria-label="Dismiss" onClick={onDismiss}>
        ×
      </button>
    </section>
  );
}
