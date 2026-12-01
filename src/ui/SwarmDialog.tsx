import type { Signal } from '@preact/signals';
import { fmt } from '../engine/num';
import { jellyGain, SWARM, type Action, type GameState } from '../engine/engine';

export interface SwarmDialogProps {
  state: GameState;
  /** Whether the confirmation is open: UI state, never saved. */
  open: Signal<boolean>;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The swarm confirmation: what resets and what is kept, read from the engine's
 * one table (`SWARM`), and the jelly to be gained. Only `Swarm` dispatches.
 */
export function SwarmDialog({ state, open, dispatch, now }: SwarmDialogProps) {
  const close = () => (open.value = false);
  const confirm = () => {
    dispatch({ type: 'swarm', at: now() });
    close();
  };
  return (
    <section class="swarm" role="dialog" aria-label="Swarm">
      <div class="tally">
        <div>
          <h3>Resets</h3>
          <ul aria-label="Resets">
            {SWARM.resets.map((i) => (
              <li>{i.label}</li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Keeps</h3>
          <ul aria-label="Keeps">
            {SWARM.keeps.map((i) => (
              <li>{i.label}</li>
            ))}
          </ul>
        </div>
      </div>
      <p class="readout">{`+${fmt(jellyGain(state))} royal jelly`}</p>
      {/* The swarm stops in the bivouac (spec 13): the jelly is spent there, before the next hive is founded. */}
      <p>Royal jelly is spent in the bivouac, before the new hive is founded.</p>
      <p class="swarm-actions">
        <button type="button" onClick={close}>
          Cancel
        </button>{' '}
        <button type="button" onClick={confirm}>
          Swarm
        </button>
      </p>
    </section>
  );
}
