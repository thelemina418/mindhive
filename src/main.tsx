import { render } from 'preact';
import { signal } from '@preact/signals';
import { App, type View } from './ui/App';
import { Elsewhere } from './ui/Elsewhere';
import { browserClaims, createTab } from './ui/tab';
import { browserNotifier } from './ui/notifier';
import { initialState } from './engine/engine';
import './ui/fonts.css';
// Stylesheets in cascade order.
import './ui/style.css';
import './ui/layout.css';
import './ui/almanac.css';
import './ui/habits.css';
import './ui/dayview.css';

// The host is the only place that reads the clock; the engine is handed times.
const now = () => Date.now();
// This tab takes the hive on opening; any other tab freezes (ADR 0009). With
// no save of its own, the store imports the game as built's (ADR 0017).
const notifier = browserNotifier(() => host.state.value.mute);
const host = createTab({ storage: localStorage, claims: browserClaims(), page: { doc: document, win: window, ...notifier }, now, fresh: initialState });
// The view on screen: the hive, or the Almanac once disclosed.
const view = signal<View>('hive');
const loop = () => {
  host.frame(now());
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
      view={view}
      saves={{
        exportText: host.exportText,
        importText: host.importText,
        clearSave: () => {
          if (host.clearSave()) view.value = 'hive';
        },
      }}
    />
  </>,
  document.getElementById('app')!,
);
