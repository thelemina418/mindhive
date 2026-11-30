import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type BeginDraft, type Inspected, type PanelTab, type Picked, type View } from './ui/App';
import { StaleNotice } from './ui/StaleNotice';
import { leaveFinaleByKey } from './ui/Finale';
import { createHost, freshSeed } from './ui/host';
import { initialState, type Concept } from './engine/engine';
import { createSaveStore } from './save/store';
import { FIT, type Viewport } from './ui/viewport';
import { startAutosave } from './save/autosave';
import './ui/fonts.css';
import './ui/style.css';
import './ui/views.css';
import './ui/layout.css';

// The host is the only place that reads the clock; the engine is handed times.
const now = () => Date.now();
const store = createSaveStore(localStorage);
// A new game lays its first hive out from a fresh seed.
const host = createHost(store.load() ?? initialState(freshSeed()), now());
// Mirrors store.stale after every write, so the notice can follow it.
const stale = signal(false);
// What the player has picked up to place on the hive.
const picked = signal<Picked | null>(null);
// What the player is dragging; a release anywhere, even off the page, ends it.
const drag = signal<Picked | null>(null);
// The cell shown in the Inspector; any click on a cell sets it.
const inspected = signal<Inspected | null>(null);
// The Begin flow dialog's choices while it is open.
const begin = signal<BeginDraft | null>(null);
// The view on screen: the hive, or the Almanac or Grimoire once disclosed.
const view = signal<View>('hive');
// Whether the swarm confirmation is open.
const swarming = signal(false);
// The tending panel's tab chosen.
const tab = signal<PanelTab>('glyphs');
// Reduced motion, as the player's system asks: the qi holds still, and the stylesheet stops every fade.
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const still = signal(motion.matches);
motion.addEventListener('change', () => (still.value = motion.matches));
// The Grimoire entry opened, shown below its list.
const entry = signal<Concept | null>(null);
// The map's pan and zoom, fitted at load: kept across views, never saved.
const viewport = signal<Viewport>(FIT);
const endDrag = () => (drag.value = null);
document.addEventListener('pointerup', endDrag);
document.addEventListener('pointercancel', endDrag);
// Any key leaves the finale (#53) while it shows.
document.addEventListener('keydown', () => leaveFinaleByKey(host.state.value, host.dispatch, now()));
const save = () => {
  store.save(host.state.value);
  stale.value = store.stale;
};

// Trust accounting: hidden flow time is provisional until the honesty report.
const reportVisibility = () =>
  host.dispatch({ type: document.visibilityState === 'hidden' ? 'hide' : 'show', at: now() });
reportVisibility();
document.addEventListener('visibilitychange', reportVisibility);
// Registered after reportVisibility so the save on hiding includes the hide.
startAutosave(save, document);

const loop = () => {
  host.frame(now());
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);

const importText = (text: string): boolean => {
  const result = store.importText(text);
  if (result.ok) host.replace(result.state);
  stale.value = store.stale;
  return result.ok;
};

render(
  <>
    <StaleNotice stale={stale} reload={() => location.reload()} />
    <App
      state={host.state}
      dispatch={host.dispatch}
      now={now}
      picked={picked}
      drag={drag}
      inspected={inspected}
      begin={begin}
      view={view}
      entry={entry}
      tab={tab}
      still={still}
      viewport={viewport}
      swarming={swarming}
      saves={{ exportText: () => store.exportText(host.state.value), importText }}
    />
  </>,
  document.getElementById('app')!,
);
