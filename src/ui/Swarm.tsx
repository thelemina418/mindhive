/**
 * Swarm (spec 06, UI): a tending control at the bottom of the tending panel,
 * under its sections (#322; was in the session bar), shown once any shell has
 * fallen (`showsSwarm`) and drawn disabled while `permits` waits (focus, a
 * breather, a report owed). From a fallen shell it swarms at once. From one
 * still standing it asks once, in one line in its place (`Swarm · Gamaliel
 * stands · no bounty`), with `Swarm` and `Stay`: the asking is UI state,
 * never saved.
 */
import { useSignal } from '@preact/signals';
import { permits, swarmAsks, type Action, type GameState } from '../engine/engine';
import { sender } from './send';

export interface SwarmProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

export function Swarm({ state: s, dispatch, now }: SwarmProps) {
  const asking = useSignal(false);
  const send = sender(s, dispatch, now);
  const may = permits(s, { type: 'swarm' }) === true;
  const ask = swarmAsks(s);
  if (asking.value && may && ask !== null) {
    return (
      <p class="swarm-row swarm-ask">
        <span class="readout">{ask}</span>
        <button type="button" onClick={() => ((asking.value = false), send({ type: 'swarm' }))}>
          Swarm
        </button>
        <button type="button" onClick={() => (asking.value = false)}>
          Stay
        </button>
      </p>
    );
  }
  return (
    <p class="swarm-row">
      <button type="button" class="swarm" disabled={!may} onClick={() => (ask === null ? send({ type: 'swarm' }) : (asking.value = true))}>
        Swarm
      </button>
    </p>
  );
}
