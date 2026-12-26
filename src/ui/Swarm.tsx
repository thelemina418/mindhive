/**
 * Swarm (spec 06, Between shells): the foot of the tending panel, under its
 * groups (#322). Its line says where the next swarm goes and when
 * (`Swarms to Samael when Gamaliel falls`, `swarmLine`), so a swarm by itself
 * never surprises the player once the ladder is shown. The row, and Swarm
 * by hand, come once any shell has fallen (`showsSwarm`), Swarm drawn
 * disabled while a report is owed or no shell is marked; while a focus session or a breather runs it is gone, its room
 * kept (ADR 0025, Focus keeps the panel; #386). From a fallen shell it
 * swarms at once. From one
 * still standing it asks once, in one line in its place naming where it
 * flies (`Swarm to Samael · Gamaliel stands · no bounty`), with `Swarm` and `Stay`: the asking is UI state,
 * never saved. The same row stands on the Tree, under the marked shell's
 * readout (#471), where the panel is not beside it (`onTree`). The royal
 * jelly is in the top strip's ledger (`Jelly`, #504).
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
  /** On the Tree: drawn there only where the panel, which has the row too, is not beside it (a phone). */
  onTree?: boolean;
}

/** The royal jelly held, `Royal jelly · 12`, once any has been (`showsJelly`): the last of the top strip's ledger (#504), under a caption that says `Jelly`. */
export function Jelly({ state }: { state: GameState }) {
  if (!showsJelly(state)) return null;
  return (
    <p class="ledger" data-slot="jelly">
      <span class="name">
        <span class="visually-hidden">Royal </span>jelly
      </span>
      <span class="sep"> · </span>
      <span class="value">
        <span class="figure">{fmt(state.jelly)}</span>
      </span>
    </p>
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
      <p class="swarm-row swarm-ask" data-tree={onTree || undefined}>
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
    <p class="swarm-row" data-tree={onTree || undefined}>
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
