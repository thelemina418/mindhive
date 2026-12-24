/**
 * Swarm (spec 06, Between shells): the foot of the tending panel, under its
 * groups (#322). Its line says where the next swarm goes and when
 * (`Swarms to Samael when Gamaliel falls`, `swarmLine`), so a swarm by itself
 * never surprises the player once the ladder is shown. The row, and Swarm
 * by hand, come once any shell has fallen (`showsSwarm`), Swarm drawn
 * disabled while a report is owed or no shell is scouted; while a focus session or a breather runs it is gone, its room
 * kept (ADR 0025, Focus keeps the panel; #386). The royal jelly held stands
 * at its left (`Royal jelly · 12`; it left the top strip, #368), once any
 * has been (`showsJelly`). From a fallen shell it swarms at once. From one
 * still standing it asks once, in one line in its place naming where it
 * flies (`Swarm to Samael · Gamaliel stands · no bounty`), with `Swarm` and `Stay`: the asking is UI state,
 * never saved. The same row stands on the Tree, under the scouted shell's
 * readout (#471), where the jelly already leads the page (`onTree`).
 */
import { useSignal } from '@preact/signals';
import { permits, showsJelly, showsSwarm, swarmAsks, swarmLine, type Action, type GameState } from '../engine/engine';
import { fmt } from '../engine/num';
import { inSession, StandIn } from './MarkRow';
import { sender } from './send';

export interface SwarmProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** On the Tree: the row without the jelly, which leads that page. */
  onTree?: boolean;
}

/** The royal jelly held, `Royal jelly · 12`, once any has been (`showsJelly`): beside Swarm, and over the Tree, where it is spent. */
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

export function Swarm({ state: s, dispatch, now, onTree = false }: SwarmProps) {
  const asking = useSignal(false);
  const send = sender(s, dispatch, now);
  const may = permits(s, { type: 'swarm' }) === true;
  const ask = swarmAsks(s);
  // The whole row from the first defeat, as the first screen holds nothing of the ladder (spec 03, Disclosure).
  if (!showsSwarm(s)) return null;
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
      {!onTree && <Jelly state={s} />}
      <span class="readout swarm-line">{swarmLine(s)}</span>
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
