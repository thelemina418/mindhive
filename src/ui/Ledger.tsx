import type { ComponentChildren } from 'preact';
import { fmt, fmtRate, type Num } from '../engine/num';
import { goal, jellyGain, jellyProgress, permits, type GameState } from '../engine/engine';
import { ConquestEntry } from './ConquestEntry';
import { Held } from './LedgerValue';

export interface LedgerProps {
  state: GameState;
  /** Qi/s of Spirit at the Heart, in the mode producing now. */
  spirit: Num;
  /** Honey/s (#187): the rate honey grows at in the mode producing now, or in tending what the layout would make in focus, and that mode. */
  honeyRate: { perSecond: Num; mode: 'focus' | 'breather' };
  /** What the game has disclosed of the ledger. */
  shows: { spirit: boolean; jelly: boolean; goal: boolean; target: boolean; swarm: boolean };
  /** Opens the swarm confirmation. */
  onSwarm: () => void;
  /** Opens the Inspector on the Heart, where the breakdown shows how honey is made (spec 12). */
  onHoney?: () => void;
  /** Opens the Inspector on the Queen levels bought, read-only (spec 13). */
  onJelly?: () => void;
  /** Opens the Grimoire entry the Goal points to (spec 12), when it points to one the Grimoire shows; the Goal is plain text otherwise. */
  onGoalHint?: (() => void) | undefined;
  /** The swarm confirmation while it is open, dropped from the ledger. */
  children?: ComponentChildren;
}

/** The Goal entry: its name, then its sentence. */
const GoalEntry = ({ children }: { children: ComponentChildren }) => (
  <p class="entry goal">
    <span class="name">Goal</span> · <span class="number">{children}</span>
  </p>
);

/**
 * The ledger (09-look-and-feel.md): the strip beneath the session bar holding
 * the hive's honey and the target's conquest beside it, its other stores and the Goal, each as
 * `name · number` once disclosed, with Swarm at its end, drawn disabled while the engine does not permit it (spec 11). It
 * only reports (spec 13): Swarm is the one action it holds, the tithe and
 * auto-swarm standing in the side column. It shows in every mode and every
 * view. Production is read here, never in the bar: honey/s beside honey (#187).
 */
export function Ledger({ state: s, spirit, honeyRate, shows, onSwarm, onHoney, onJelly, onGoalHint, children }: LedgerProps) {
  const swarming = permits(s, { type: 'swarm' }) === true;
  return (
    <div class="ledger" aria-label="Ledger">
      {/* Honey opens its breakdown in the Inspector, in any mode (spec 12). */}
      <button type="button" class="entry opens" onClick={() => onHoney?.()}>
        <span class="name">Honey</span> · <Held value={fmt(s.honey)} /> · <Held value={fmtRate(honeyRate.perSecond)} tail={`/s in ${honeyRate.mode}`} />
      </button>
      {/* The target's conquest sits beside honey, which pays for it (spec 11). */}
      {shows.target && <ConquestEntry state={s} />}
      {/* Royal jelly opens the Queen levels bought in the Inspector (spec 13). */}
      {shows.jelly && (
        <button type="button" class="entry opens" onClick={() => onJelly?.()}>
          <span class="name">Royal jelly</span> · <Held value={fmt(s.royalJelly)} />
        </button>
      )}
      {shows.spirit && (
        <p class="entry">
          <span class="name">Spirit</span> · <Held value={fmtRate(spirit)} tail=" qi/s at the Heart" />
        </p>
      )}
      {/* A Goal with a Grimoire hint opens that entry (spec 12). */}
      {shows.goal &&
        (onGoalHint ? (
          <button type="button" class="entry goal opens" onClick={onGoalHint}>
            <span class="name">Goal</span> · <span class="number">{goal(s)}</span>
          </button>
        ) : (
          <GoalEntry>{goal(s)}</GoalEntry>
        ))}
      {shows.swarm && (
        <button type="button" class="swarm-button" aria-disabled={swarming ? undefined : true} onClick={() => swarming && onSwarm()}>
          Swarm · <Held value={fmt(jellyGain(s))} tail=" jelly" />
          {/* Progress to the next jelly (spec 16): the part of the jelly sum above its floor, empty with no conquests. */}
          <span class="next-jelly" aria-hidden="true">
            <span style={{ width: `${jellyProgress(s) * 100}%` }} />
          </span>
        </button>
      )}
      {children}
    </div>
  );
}
