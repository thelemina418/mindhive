import { render } from 'preact';
import { App } from './ui/App';
import { SaveControls } from './ui/SaveControls';
import { createShell } from './ui/shell';
import { initialState } from './engine/engine';
import { createSaveStore } from './save/store';
import { startAutosave } from './save/autosave';
import './ui/style.css';

// The shell is the only place that reads the clock; the engine is handed times.
const now = () => Date.now();
const store = createSaveStore(localStorage);
const shell = createShell(store.load() ?? initialState(), now());

// Trust accounting: hidden flow time is provisional until the honesty report.
const reportVisibility = () =>
  shell.dispatch({ type: document.visibilityState === 'hidden' ? 'hide' : 'show', at: now() });
reportVisibility();
document.addEventListener('visibilitychange', reportVisibility);
// Registered after reportVisibility so the save on hiding includes the hide.
startAutosave(() => store.save(shell.state.value), document);

const loop = () => {
  shell.frame(now());
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);

const importText = (text: string): boolean => {
  const result = store.importText(text);
  if (result.ok) shell.replace(result.state);
  return result.ok;
};

render(
  <>
    <App state={shell.state} dispatch={shell.dispatch} now={now} />
    <SaveControls exportText={() => store.exportText(shell.state.value)} importText={importText} />
  </>,
  document.getElementById('app')!,
);
