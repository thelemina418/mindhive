import { render } from 'preact';
import { signal } from '@preact/signals';
import { App } from './ui/App';
import { SaveControls } from './ui/SaveControls';
import { StaleNotice } from './ui/StaleNotice';
import { createShell } from './ui/shell';
import { initialState } from './engine/engine';
import { createSaveStore } from './save/store';
import { startAutosave } from './save/autosave';
import './ui/style.css';

// The shell is the only place that reads the clock; the engine is handed times.
const now = () => Date.now();
const store = createSaveStore(localStorage);
const shell = createShell(store.load() ?? initialState(), now());
// Mirrors store.stale after every write, so the notice can follow it.
const stale = signal(false);
const save = () => {
  store.save(shell.state.value);
  stale.value = store.stale;
};

// Trust accounting: hidden flow time is provisional until the honesty report.
const reportVisibility = () =>
  shell.dispatch({ type: document.visibilityState === 'hidden' ? 'hide' : 'show', at: now() });
reportVisibility();
document.addEventListener('visibilitychange', reportVisibility);
// Registered after reportVisibility so the save on hiding includes the hide.
startAutosave(save, document);

const loop = () => {
  shell.frame(now());
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);

const importText = (text: string): boolean => {
  const result = store.importText(text);
  if (result.ok) shell.replace(result.state);
  stale.value = store.stale;
  return result.ok;
};

render(
  <>
    <StaleNotice stale={stale} reload={() => location.reload()} />
    <App state={shell.state} dispatch={shell.dispatch} now={now} />
    <SaveControls exportText={() => store.exportText(shell.state.value)} importText={importText} />
  </>,
  document.getElementById('app')!,
);
