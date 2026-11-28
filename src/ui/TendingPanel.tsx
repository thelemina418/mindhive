import type { Signal } from '@preact/signals';
import { isBreather, stoneMadeBy, type GameState } from '../engine/engine';
import { BreatherSummary, SessionSummary } from './SessionSummary';

/** The tending panel's tabs, in the order they stand, each with its name on the strip. */
const TABS = [
  ['glyphs', 'Glyphs'],
  ['zodiac', 'Zodiac'],
  ['queen', 'Queen'],
  ['planets', 'Planets'],
] as const;

/** One of the tending panel's tabs. */
export type PanelTab = (typeof TABS)[number][0];

const TAB_NAMES = Object.fromEntries(TABS) as Record<PanelTab, string>;

/** The tabs the game has disclosed, in order: Glyphs always, the rest as their contents appear (the Zodiac's signs or decans). */
export function panelTabs(shows: ReadonlySet<string>): PanelTab[] {
  return TABS.map(([t]) => t).filter((t) => t === 'glyphs' || shows.has(t) || (t === 'zodiac' && shows.has('decans')));
}

/** The tab on show: the one chosen if it is disclosed, else Glyphs. */
export const openTab = (tabs: readonly PanelTab[], chosen: PanelTab | undefined): PanelTab => (chosen && tabs.includes(chosen) ? chosen : 'glyphs');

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
 * The Last session card at the head of the tending panel: the last session's
 * or breather's summary, until the next one starts. Withheld while the
 * honesty question is owed, since the summary waits on its answer.
 */
export function LastSession({ state }: { state: GameState }) {
  const { report } = state;
  if (!report || state.honesty) return null;
  return (
    <section class="card last-session" aria-label="Last session">
      <h2 class="label">Last session</h2>
      {isBreather(report) ? <BreatherSummary result={report} made={stoneMadeBy(state, report.stone)} /> : <SessionSummary report={report} made={stoneMadeBy(state, report.stone)} />}
    </section>
  );
}
