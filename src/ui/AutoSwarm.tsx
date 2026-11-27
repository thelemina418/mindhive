import { D, fmt, type Num } from '../engine/num';
import { lastSwarmJelly, type Action, type GameState } from '../engine/engine';

/** The control's words: `Auto-swarm · off`, or `Auto-swarm · at <n> royal jelly` while on. */
export const autoSwarmLabel = ({ autoSwarm: { on, threshold } }: GameState): string =>
  on && threshold ? `Auto-swarm · at ${fmt(threshold)} royal jelly` : 'Auto-swarm · off';

/**
 * The auto-swarm control beside the Swarm button (spec 08, #55), shown in
 * tending from the crossing. Clicking it opens the Inspector on auto-swarm.
 */
export function AutoSwarmControl({ state, onOpen }: { state: GameState; onOpen: () => void }) {
  return (
    <button type="button" class="auto-swarm" aria-pressed={state.autoSwarm.on} onClick={onOpen}>
      {autoSwarmLabel(state)}
    </button>
  );
}

/** The value of the form control an input event came from. */
const valueOf = (e: Event): string => (e.currentTarget as HTMLInputElement).value;

export interface AutoSwarmInspectorProps {
  state: GameState;
  /** Sends `setAutoSwarm`. */
  dispatch: (action: Action) => void;
  /** Wall-clock ms, stamping the actions sent. */
  now: () => number;
}

/**
 * The Inspector on auto-swarm: the setting, what it does, the jelly the last
 * swarm paid, a threshold to type and one switch. With no threshold set it
 * suggests the last swarm's jelly; the engine refuses a threshold that is
 * not a whole number of at least 1.
 */
export function AutoSwarmInspector({ state, dispatch, now }: AutoSwarmInspectorProps) {
  const { on, threshold } = state.autoSwarm;
  const last = lastSwarmJelly(state);
  const shown: Num | null = threshold ?? last;
  const send = (setting: { on: boolean; threshold: Num | null }) => dispatch({ type: 'setAutoSwarm', ...setting, at: now() });
  return (
    <aside class="inspector auto-swarm" aria-label="Inspector">
      <p>{autoSwarmLabel(state)}</p>
      <p>Swarms by itself as a session or breather ends, once a swarm would pay the threshold</p>
      {last && <p>{`Last swarm paid ${fmt(last)} royal jelly`}</p>}
      <label>
        Threshold{' '}
        <input
          type="number"
          min={1}
          step={1}
          aria-label="Auto-swarm threshold, royal jelly"
          value={shown ? shown.toString() : ''}
          onChange={(e) => {
            const text = valueOf(e).trim();
            if (text) send({ on, threshold: D(text) });
          }}
        />
        <span> royal jelly</span>
      </label>{' '}
      {on ? (
        <button type="button" onClick={() => send({ on: false, threshold })}>
          Turn off
        </button>
      ) : (
        shown && (
          <button type="button" onClick={() => send({ on: true, threshold: shown })}>
            {`Turn on at ${fmt(shown)}`}
          </button>
        )
      )}
    </aside>
  );
}
