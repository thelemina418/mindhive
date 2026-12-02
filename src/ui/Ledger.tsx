import type { ComponentChildren } from 'preact';
import { fmt, fmtRate, type Num } from '../engine/num';
import { arcStanding, goal, jellyGain, type ArcStanding, type GameState } from '../engine/engine';
import { ConquestEntry } from './ConquestEntry';
import { Value } from './LedgerValue';

export interface LedgerProps {
  state: GameState;
  /** Qi/s of Spirit at the Heart, in the mode producing now. */
  spirit: Num;
  /** What the game has disclosed of the ledger. */
  shows: { spirit: boolean; jelly: boolean; goal: boolean; target: boolean; swarm: boolean };
  /** Whether Swarm acts now: in tending with nothing owed. Otherwise it is drawn disabled. */
  acting: boolean;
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

/** One ledger entry: its name, then its number. */
const Entry = ({ name, goal, children }: { name: string; goal?: boolean; children: ComponentChildren }) => (
  <p class={goal ? 'entry goal' : 'entry'}>
    <span class="name">{name}</span> · <span class="number">{children}</span>
  </p>
);

/** The arc's copy: `Albedo begins · Citrinitas needs ♄ unsealed`, `begins` only in the hive it was entered in. */
export const arcLine = ({ arc, entered, next }: ArcStanding): string =>
  [`${arc}${entered ? ' begins' : ''}`, ...(next ? [`${next.arc} needs ${next.needs}`] : [])].join(' · ');

/** The arc entry, a milestone while this hive is the one it was entered in. */
const ArcEntry = ({ standing }: { standing: ArcStanding }) => (
  <p class={standing.entered ? 'entry arc milestone' : 'entry arc'}>
    <span class="name">Arc</span> · <span class="number">{arcLine(standing)}</span>
  </p>
);

/**
 * The ledger (09-look-and-feel.md): the strip beneath the session bar holding
 * the hive's honey and the target's conquest beside it, its other stores and the Goal, each as
 * `name · number` once disclosed, with Swarm at its end, drawn disabled outside tending (spec 11). It
 * only reports (spec 13): Swarm is the one action it holds, the tithe and
 * auto-swarm standing in the side column. It shows in every mode and every
 * view. Production is read here, never in the bar.
 */
export function Ledger({ state: s, spirit, shows, acting, onSwarm, onHoney, onJelly, onGoalHint, children }: LedgerProps) {
  return (
    <div class="ledger" aria-label="Ledger">
      {/* Honey opens its breakdown in the Inspector, in any mode (spec 12). */}
      <button type="button" class="entry opens" onClick={() => onHoney?.()}>
        <span class="name">Honey</span> · <span class="number"><Value>{fmt(s.honey)}</Value></span>
      </button>
      {/* The target's conquest sits beside honey, which pays for it (spec 11). */}
      {shows.target && <ConquestEntry state={s} />}
      {/* Royal jelly opens the Queen levels bought in the Inspector (spec 13). */}
      {shows.jelly && (
        <button type="button" class="entry opens" onClick={() => onJelly?.()}>
          <span class="name">Royal jelly</span> · <span class="number"><Value>{fmt(s.royalJelly)}</Value></span>
        </button>
      )}
      {shows.spirit && (
        <Entry name="Spirit">
          <Value>{fmtRate(spirit)}</Value> qi/s at the Heart
        </Entry>
      )}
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
      {/* The arc named, beside the Goal (spec 14); its crossing marked in the hive it was entered in. Placed provisionally until the planet bar is rebuilt. */}
      <ArcEntry standing={arcStanding(s)} />
      {shows.swarm && (
        <button type="button" class="swarm-button" aria-disabled={acting ? undefined : true} onClick={() => acting && onSwarm()}>
          {`Swarm · ${fmt(jellyGain(s))} jelly`}
        </button>
      )}
      {children}
    </div>
  );
}
