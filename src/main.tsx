import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './ui/App';
import { Elsewhere } from './ui/Elsewhere';
import { browserClaims, createTab } from './ui/tab';
import { browserNotifier } from './ui/notifier';
import { drawn, drawsNow } from './ui/frames';
import { askToKeep } from './ui/keeper';
import { meetNotes } from './ui/notesSeen';
import { keepGame } from './ui/offline';
import { initialState, newGame, toSeed, type GameState } from './engine/engine';
import { speeded } from './ui/speed';
import { shellParam, standing } from './ui/shell-param';
import './ui/fonts.css';
// Stylesheets in cascade order.
import './ui/style.css';
import './ui/controls.css';
import './ui/layout.css';
import './ui/strip.css';
import './ui/frame.css';
import './ui/inspector.css';
import './ui/inspector-groups.css';
import './ui/map.css';
import './ui/beeline.css';
import './ui/map-classes.css';
import './ui/map-heart.css';
import './ui/map-bees.css';
import './ui/map-motion.css';
import './ui/panels.css';
import './ui/mark-rows.css';
import './ui/training-queue.css';
import './ui/mark-ticks.css';
import './ui/session-view.css';
import './ui/buildings.css';
import './ui/honey.css';
import './ui/goods.css';
import './ui/abilities.css';
import './ui/oak.css';
import './ui/tree.css';
import './ui/tree-plan.css';
import './ui/swarm-sheet.css';
import './ui/tree-queen.css';
import './ui/tree-next.css';
import './ui/tree-foot.css';
import './ui/second-hive.css';
import './ui/crossroads.css';
import './ui/oak-sheet.css';
import './ui/crossroads-card.css';
import './ui/tree-fit.css';
import './ui/session.css';
import './ui/begin.css';
import './ui/planner.css';
import './ui/session-strip.css';
import './ui/planet-levels.css';
import './ui/report.css';
import './ui/replay.css';
import './ui/research.css';
import './ui/keys.css';
import './ui/settings.css';
import './ui/patch-notes.css';
import './ui/save.css';
import './ui/profile.css';
import './ui/story.css';
import './ui/passage.css';
import './ui/first-hive.css';
import './ui/works.css';
import './ui/heroes.css';
import './ui/hero-page.css';
import './ui/joined.css';
import './ui/hero-art.css';
import './ui/almanac.css';
import './ui/almanac-place.css';
import './ui/almanac-marks.css';
import './ui/habits.css';
import './ui/dayview.css';
import './ui/grimoire.css';
import './ui/grimoire-hollows.css';
import './ui/phone.css';
import './ui/phone-session.css';
import './ui/phone-begin.css';
import './ui/phone-touch.css';
import './ui/phone-sideways.css';
import './ui/phone-sideways-narrow.css';
import './ui/phone-sideways-sheets.css';

// The host is the only place that reads the clock; the engine is handed times.
// The bees move by the wall clock; in development builds `?speed=30` plays
// the host's time faster (compiled out of production, where DEV is false).
const wall = () => Date.now();
const now = import.meta.env.DEV ? speeded(wall, location.search) : wall;
// In development builds `?shell=ghagsheblah` begins a new game on that shell (`npm run measure -- --shell`).
const shell = import.meta.env.DEV ? shellParam(location.search) : 'propylaia';
// And `?standing=armoury` begins it with one standing (`npm run measure`), `?standing=nurse` with a nursery and two nurses too (`-- --nurse`).
const begun = (fresh: GameState): GameState => (import.meta.env.DEV && location.search.includes('standing=') ? standing(location.search, fresh) : newGame(fresh));
// This tab takes the hive on opening; any other tab freezes (ADR 0009). With
// no save of its own, the store imports the game as built's (ADR 0017). A
// new game's map is laid out from a seed the host draws here.
const notifier = browserNotifier(() => host.state.value.mute);
const host = createTab({ storage: localStorage, claims: browserClaims(), page: { doc: document, win: window, ...notifier, askToKeep }, now, fresh: () => begun(initialState(toSeed(Math.random() * 2 ** 32), shell)) });
meetNotes(host.state.value.credited);
// The view on screen: the hive, or the Almanac once disclosed.
const view = signal<View>('hive');
// The cell clicked into the Inspector.
const selected = signal<string | null>(null);
let last = 0;
const loop = (at: number) => {
  if (drawsNow(at - last, drawn.motion, host.state.value.session.mode === 'tending')) {
    last = at;
    host.frame(now());
  }
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);
// Frames stop in a hidden tab; the clock keeps running there.
setInterval(() => host.frame(now()), 1_000);

render(
  <>
    <Elsewhere held={host.held} useHere={host.useHere} />
    <App
      state={host.state}
      dispatch={host.dispatch}
      now={now}
      wall={wall}
      view={view}
      selected={selected}
      saves={{
        exportText: host.exportText,
        setAside: host.setAside,
        importText: host.importText,
        clearSave: (keepFocus) => {
          if (host.clearSave(keepFocus)) view.value = 'hive';
        },
      }}
    />
  </>,
  document.getElementById('app')!,
);

// Kept to open without a connection (ADR 0044): never in development, where a kept file would hide an edit.
if (import.meta.env.PROD) keepGame();
