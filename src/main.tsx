import { render } from 'preact';
import { App } from './ui/App';
import { createShell } from './ui/shell';
import { initialState } from './engine/engine';
import './ui/style.css';

// The shell is the only place that reads the clock; the engine is handed times.
const now = () => Date.now();
const shell = createShell(initialState(), now());

// Trust accounting: hidden flow time is provisional until the honesty report.
const reportVisibility = () =>
  shell.dispatch({ type: document.visibilityState === 'hidden' ? 'hide' : 'show', at: now() });
reportVisibility();
document.addEventListener('visibilitychange', reportVisibility);

const loop = () => {
  shell.frame(now());
  requestAnimationFrame(loop);
};
requestAnimationFrame(loop);

render(<App state={shell.state} dispatch={shell.dispatch} now={now} />, document.getElementById('app')!);
