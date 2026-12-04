import type { Signal } from '@preact/signals';
import { add, fmt, fmtProgress, toNumber } from '../engine/num';
import { jellyGain, jellyPaid, nextJellyGate, swarmHardening, SWARM, TUNING, type Action, type GameState } from '../engine/engine';
import { multiplierReadout } from './format';

/**
 * The Next hive block's lines (spec 14, the swarm shows its cost), each a
 * line maker so a later one is one more entry: how much harder the next
 * hive's qliphoth are, with the total over every swarm behind it; the royal
 * jelly gained; and the next jelly gate, counting this swarm's jelly.
 */
const NEXT_HIVE: readonly ((state: GameState) => readonly string[])[] = [
  (s) => [`Qliphoth ${multiplierReadout(TUNING.conquest.swarmFactor)} harder · ${multiplierReadout(toNumber(swarmHardening(s.swarms + 1)))} after ${s.swarms + 1} ${s.swarms + 1 === 1 ? 'swarm' : 'swarms'}`],
  (s) => [`+${fmt(jellyGain(s))} royal jelly`],
  (s) => {
    const paid = add(jellyPaid(s), jellyGain(s));
    const gate = nextJellyGate(paid);
    return gate ? [`Next jelly gate · ${fmtProgress(paid, gate.threshold)} · ${gate.opens}`] : [];
  },
];

export interface SwarmDialogProps {
  state: GameState;
  /** Whether the confirmation is open: UI state, never saved. */
  open: Signal<boolean>;
  dispatch: (action: Action) => void;
  now: () => number;
}

/**
 * The swarm confirmation: what resets and what is kept, read from the engine's
 * one table (`SWARM`), and the next hive: how much harder, the jelly to be
 * gained and the next jelly gate (spec 14). Only `Swarm` dispatches.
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
            {SWARM.keeps.filter((i) => i.listed?.(state) ?? true).map((i) => (
              <li>{i.label}</li>
            ))}
          </ul>
        </div>
      </div>
      <div class="next-hive">
        <h3>Next hive</h3>
        <ul class="readout" aria-label="Next hive">
          {NEXT_HIVE.flatMap((line) => line(state)).map((l) => (
            <li>{l}</li>
          ))}
        </ul>
      </div>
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
