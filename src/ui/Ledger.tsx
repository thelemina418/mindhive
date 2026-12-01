import type { ComponentChildren } from 'preact';
import { fmt, fmtRate, type Num } from '../engine/num';
import { goal, jellyGain, type GameState, type Tithe } from '../engine/engine';
import { AutoSwarmControl } from './AutoSwarm';
import { ConquestEntry } from './ConquestEntry';
import { TitheControl } from './TitheControl';

export interface LedgerProps {
  state: GameState;
  /** Qi/s of Spirit at the Heart, in the mode producing now. */
  spirit: Num;
  /** What the game has disclosed of the ledger. */
  shows: { spirit: boolean; jelly: boolean; goal: boolean; target: boolean; swarm: boolean; autoSwarm: boolean };
  /** Whether Swarm, Auto-swarm and the tithe act now: in tending with nothing owed. Otherwise they are drawn disabled. */
  acting: boolean;
  /** Opens the swarm confirmation. */
  onSwarm: () => void;
  /** Opens the Inspector on auto-swarm. */
  onAutoSwarm: () => void;
  /** Sets the tithe. */
  onTithe: (tithe: Tithe) => void;
  /** Opens the Inspector on the Heart, where the breakdown shows how honey is made (spec 12). */
  onHoney?: () => void;
  /** Opens the Grimoire entry the Goal points to (spec 12), when it points to one the Grimoire shows; the Goal is plain text otherwise. */
  onGoalHint?: (() => void) | undefined;
  /** The swarm confirmation while it is open, dropped from the ledger. */
  children?: ComponentChildren;
}

/** One ledger entry: its name, then its number. */
const Entry = ({ name, goal, children }: { name: string; goal?: boolean; children: ComponentChildren }) => (
  <p class={goal ? 'entry goal' : 'entry'}>
    <span class="name">{name}</span> · <span class="number">{children}</span>
  </p>
);

/**
 * The ledger (09-look-and-feel.md): the strip beneath the session bar holding
 * the hive's honey and the target's conquest and tithe beside it, its other stores and the Goal, each as
 * `name · number` once disclosed, with Swarm and Auto-swarm at its end, drawn disabled outside tending (spec 11). It
 * shows in every mode and every view. Production is read here, never in the bar.
 */
export function Ledger({ state: s, spirit, shows, acting, onSwarm, onAutoSwarm, onTithe, onHoney, onGoalHint, children }: LedgerProps) {
  return (
    <div class="ledger" aria-label="Ledger">
      {/* Honey opens its breakdown in the Inspector, in any mode (spec 12). */}
      <button type="button" class="entry opens" onClick={() => onHoney?.()}>
        <span class="name">Honey</span> · <span class="number">{fmt(s.honey)}</span>
      </button>
      {/* The target's conquest sits beside honey, which pays for it (spec 11). */}
      {shows.target && <ConquestEntry state={s} />}
      {/* The tithe beside it, which sets how fast the target falls (spec 12). */}
      {shows.target && s.hive.target && <TitheControl tithe={s.tithe} disabled={!acting} onTithe={onTithe} />}
      {shows.jelly && <Entry name="Royal jelly">{fmt(s.royalJelly)}</Entry>}
      {shows.spirit && <Entry name="Spirit">{`${fmtRate(spirit)} qi/s at the Heart`}</Entry>}
      {/* A Goal with a Grimoire hint opens that entry (spec 12). */}
      {shows.goal &&
        (onGoalHint ? (
          <button type="button" class="entry goal opens" onClick={onGoalHint}>
            <span class="name">Goal</span> · <span class="number">{goal(s)}</span>
          </button>
        ) : (
          <Entry name="Goal" goal>
            {goal(s)}
          </Entry>
        ))}
      {shows.swarm && (
        <button type="button" class="swarm-button" aria-disabled={acting ? undefined : true} onClick={() => acting && onSwarm()}>
          {`Swarm · ${fmt(jellyGain(s))} jelly`}
        </button>
      )}
      {shows.autoSwarm && <AutoSwarmControl state={s} disabled={!acting} onOpen={onAutoSwarm} />}
      {children}
    </div>
  );
}
