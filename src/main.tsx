import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, clearSelectionByKey, type BeginDraft, type Inspected, type Picked, type Pointer, type View } from './ui/App';
import { listenForSheetDismissal } from './ui/BeginFocusDialog';
import { Elsewhere } from './ui/Elsewhere';
import { leaveFinaleByKey } from './ui/Finale';
import { leaveOpeningByKey } from './ui/Opening';
import { freshSeed } from './ui/host';
import { browserClaims, createTab } from './ui/tab';
import { browserNotifier } from './ui/notifier';
import { newGame, type Concept, type Hex, type PathName } from './engine/engine';
import { FIT, type Viewport } from './ui/viewport';
import type { Readout } from './ui/highlight';
import './ui/fonts.css';
// Stylesheets in cascade order: each split file follows the one it was split from.
import './ui/style.css';
import './ui/map.css';
import './ui/rows.css';
import './ui/marks.css';
import './ui/views.css';
import './ui/dayview.css';
import './ui/habits.css';
import './ui/grimoire.css';
import './ui/layout.css';
import './ui/ledger.css';
import './ui/toolbar.css';
import './ui/inspector.css';
import './ui/screens.css';

// The host is the only place that reads the clock; the engine is handed times.
const now = () => Date.now();
// This tab takes the hive on opening; any other tab freezes (ADR 0009). The
// tab saves at once on each cadence action, on pagehide and every 10 s.
// A new game lays its first hive out from a fresh seed.
// It alone announces a session's or breather's end, with the chime unless muted.
const notifier = browserNotifier(() => host.state.value.mute);
const host = createTab({ storage: localStorage, claims: browserClaims(), page: { doc: document, win: window, ...notifier }, now, fresh: () => newGame(freshSeed()) });
// What the player has picked up to place on the hive.
const picked = signal<Picked | null>(null);
// What the player is dragging; a release anywhere, even off the page, ends it.
const drag = signal<Picked | null>(null);
// Where a mouse or pen is, which a held glyph follows, and the cell it is over, which the glyph previews and whose paths are drawn.
const pointer = signal<Pointer | null>(null);
const hovered = signal<Hex | null>(null);
// The path whose letter in the paths strip a mouse or pen is over, drawn on the map.
const hoveredPath = signal<PathName | null>(null);
const hoveredReadout = signal<Readout | null>(null);
// The cell shown in the Inspector; any click on a cell sets it, and Esc clears it.
const inspected = signal<Inspected | null>(null);
document.addEventListener('keydown', (e) => clearSelectionByKey(e.key, inspected, document));
// The element level, sign or Queen item hovered or focused, previewed while nothing is clicked.
const glance = signal<Inspected | null>(null);
// Bumped each frame while a held glyph's per-cell honey/s preview is still routing (#204).
const gainsTick = signal(0);
// The Begin focus dialog's choices while it is open.
const begin = signal<BeginDraft | null>(null);
// An outside click or Esc closes the sheet, keeping its draft.
listenForSheetDismissal(document, begin);
// The view on screen: the hive, or the Almanac or Grimoire once disclosed.
const view = signal<View>('hive');
// Whether the swarm confirmation is open.
const swarming = signal(false);
// Reduced motion, as the player's system asks: the qi holds still, and the stylesheet stops every fade.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const still = signal(motion.matches);
motion.addEventListener('change', () => (still.value = motion.matches));
// The Grimoire entry opened, shown below its list.
const entry = signal<Concept | null>(null);
// The map's pan and zoom, fitted at load: kept across views, never saved.
const viewport = signal<Viewport>(FIT);
// Clear save (#92): a new game over the old, and the screen's own choices dropped with it, back to the hive.
const clearSave = () => {
  if (!host.clearSave()) return;
  view.value = 'hive';
  picked.value = drag.value = inspected.value = glance.value = begin.value = entry.value = null;
  swarming.value = false;
};
const endDrag = () => (drag.value = null);
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
// Any key leaves the finale (#53) while it shows.
document.addEventListener('keydown', () => leaveFinaleByKey(host.state.value, host.dispatch, now()));
// Enter leaves the Opening (#85) while it shows.
document.addEventListener('keydown', (e) => leaveOpeningByKey(host.state.value, host.dispatch, e.key, now()));
const loop = () => {
  host.frame(now());
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
// Frames stop in a hidden tab; the clock keeps running there. A session's or breather's end is announced on time by the tab's own one-shot timer (tab.ts), since the browser throttles this interval in a long-hidden tab.
setInterval(() => host.frame(now()), 1_000);

render(
  <>
    <Elsewhere held={host.held} useHere={host.useHere} />
    <App
      state={host.state}
      dispatch={host.dispatch}
      now={now}
      pointer={pointer}
      hovered={hovered}
      hoveredPath={hoveredPath}
      hoveredReadout={hoveredReadout}
      picked={picked}
      drag={drag}
      inspected={inspected}
      glance={glance}
      gainsTick={gainsTick}
      begin={begin}
      view={view}
      entry={entry}
      still={still}
      viewport={viewport}
      swarming={swarming}
      saves={{ exportText: host.exportText, importText: host.importText, clearSave }}
    />
  </>,
  document.getElementById('app')!,
);
