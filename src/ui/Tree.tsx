/**
 * The Tree (spec 06, The Tree; Between shells; ADR 0027): a view of the hive
 * screen in the map's place, the panel kept beside it (#504), where the next
 * hive is planned, and headed so on the line over it (`Watch`, #591). At its left the shells as one figure (`ShellTree`,
 * #557) with the one chosen read under it, where the next is marked. At its
 * right, each under a caption, and in one column before the shells: who leads and what each ability does
 * (`HeroPick`); the vows (`Vows`, #586); then what goes on past any hive: the
 * Queen, the powers as they stand and the way to the sheet they are bought on
 * (`Queen`, #584), and what the ladder gives for good, with the way to the
 * sheet that lists it all (`Spheres`, #586). At its foot, always in view, what all of it comes to: the next hive
 * and `Swarm`, the page's main action (`Swarm`, #577, #579). While a second hive's slot stands empty the
 * page may plan that one instead (#605): the same page, with the first hive's shell and Hero taken, and `Begin` for `Swarm`.
 * A shell is marked and a vow taken in a session too; the rest waits for tending.
 * Every number is a pure engine readout, and every control asks
 * `permits`, so it is drawn disabled where the engine would refuse it. No
 * control acts on more than one row.
 */
import { planningSecond, type Action, type GameState, type HeroId } from '../engine/engine';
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
  /** Whether the hive planned is the second, not begun yet, and what turns Plan to it (#605). */
  second?: boolean;
  onSecond?: (() => void) | undefined;
}

export function TreePage({ state: s, dispatch, now, onHero, onSwarmed, second = false, onSecond }: TreeProps) {
  // What is chosen is read as the hive planned would have it, and sent to the state itself.
  const p = second ? planningSecond(s) : s;
  const send = sender(s, dispatch, now);
  return (
    <>
      <section class="tree-page" aria-label="Plan">
        <div class="tree-sheet">
          <HeroPick state={p} send={send} onHero={onHero} second={second} />
          <div class="tree-left">
            <section class="tree-group" aria-label="Shells">
              <ShellTree key={String(second)} state={p} send={send} />
            </section>
            <SpheresPlace state={s} />
          </div>
          <Vows state={p} send={send} />
          <QueenPlace state={s} send={send} onSecond={onSecond} />
        </div>
      </section>
      <Swarm state={p} dispatch={dispatch} now={now} onSwarmed={onSwarmed} second={second ? s : null} />
    </>
  );
}
