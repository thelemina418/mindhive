/**
 * The Tree (spec 06, The Tree; Between shells; ADR 0027): a view of the hive
 * screen in the map's place, the panel kept beside it (#504), where the next
 * hive is planned, and headed so (#586). At its left the shells as one figure (`ShellTree`,
 * #557) with the one chosen read under it, where the next is marked. At its
 * right, each under a caption: who leads and what each ability does
 * (`HeroPick`); the vows (`Vows`, #586); then what goes on past any hive: the
 * Queen, the powers as they stand and the way to the sheet they are bought on
 * (`Queen`, #584), and what the ladder gives for good, with the way to the
 * sheet that lists it all (`Spheres`, #586). At its foot, always in view, what all of it comes to: the next hive,
 * auto-swarm, and `Swarm`, the page's main action (`Swarm`, #577, #579).
 * A shell is marked and a vow taken in a session too; the rest waits for tending.
 * Every number is a pure engine readout, and every control asks
 * `permits`, so it is drawn disabled where the engine would refuse it. No
 * control acts on more than one row.
 */
import type { Action, GameState, HeroId } from '../engine/engine';
import { HeroPick } from './HeroPick';
import { QueenPlace } from './Queen';
import { sender } from './send';
import { ShellTree } from './ShellTree';
import { SpheresPlace } from './Spheres';
import { Swarm } from './Swarm';
import { Vows } from './Vows';

export interface TreeProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** Opens the Heroes' page. */
  onHero?: ((hero: HeroId) => void) | undefined;
  /** The hive has swarmed, by hand. */
  onSwarmed?: (() => void) | undefined;
}

export function TreePage({ state: s, dispatch, now, onHero, onSwarmed }: TreeProps) {
  const send = sender(s, dispatch, now);
  return (
    <>
      <section class="tree-page" aria-label="Tree">
        <div class="tree-sheet">
          <div class="tree-left">
            <h1 class="tree-title">Plan your next hive</h1>
            <section class="tree-group" aria-label="Shells">
              <ShellTree state={s} send={send} />
            </section>
            <SpheresPlace state={s} />
          </div>
          <div class="tree-rest">
            <HeroPick state={s} send={send} onHero={onHero} />
            <Vows state={s} send={send} />
            <QueenPlace state={s} send={send} />
          </div>
        </div>
      </section>
      <Swarm state={s} dispatch={dispatch} now={now} onSwarmed={onSwarmed} />
    </>
  );
}
