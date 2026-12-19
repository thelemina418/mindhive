/**
 * Swarm (spec 06, UI): a tending control at the foot of the tending panel,
 * under its groups (#322), shown once any shell has fallen (`showsSwarm`) and
 * drawn disabled while a report is owed; while a focus session or a breather
 * runs it is gone, its room kept (ADR 0025, Focus keeps the panel; #386).
 * The royal jelly held stands at its left (`Royal jelly · 12`; it left the
 * top strip, #368), once any has been (`showsJelly`). From a fallen shell it swarms at once. From one
 * still standing it asks once, in one line in its place (`Swarm · Gamaliel
 * stands · no bounty`), with `Swarm` and `Stay`: the asking is UI state,
 * never saved.
 */
import { useSignal } from '@preact/signals';
import { permits, showsJelly, swarmAsks, type Action, type GameState } from '../engine/engine';
import { fmt } from '../engine/num';
import { inSession, StandIn } from './MarkRow';
import { sender } from './send';

export interface SwarmProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
}

/** The royal jelly held, `Royal jelly · 12`, once any has been (`showsJelly`): beside Swarm in an attempt, and over the bivouac's panel, where it is spent. */
export function Jelly({ state }: { state: GameState }) {
  if (!showsJelly(state)) return null;
  return (
    <span class="ledger" data-slot="jelly">
      <span class="name">Royal jelly</span>
      <span class="dot"> · </span>
      <span class="value">{fmt(state.jelly)}</span>
    </span>
  );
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
      <Jelly state={s} />
      {inSession(s) ? (
        <StandIn class="swarm">Swarm</StandIn>
      ) : (
        <button type="button" class="swarm" disabled={!may} onClick={() => (ask === null ? send({ type: 'swarm' }) : (asking.value = true))}>
          Swarm
        </button>
      )}
    </p>
  );
}
