/**
 * The hive screen's column (#301, #322; ADR 0024, #368): one fixed column at
 * the right of the map (under it on a phone), holding the tending panel in
 * four groups, in this order: `Bees` (the caste mix), `Front` (push, the
 * rally marker, champions, and her alarm and the walls to keep once she
 * sends husks), `Build` (the allowance, the kinds, the order builders build
 * up in) and `Strength`, each under a rule and a caption; at its foot Swarm,
 * with the royal jelly beside it once any is held. Bees and Front open the
 * panel; Build and Strength, and the controls within a group (the nurses'
 * rows, the champions' line, the wax rows), show once the page has disclosed
 * them (`disclose`, #346), each in its place in the order, so nothing appears
 * twice or moves after (philosophy, Disclosure). No group collapses, and at
 * 1280×800 an ordinary tending needs no scrolling. Swarm comes once any
 * shell has fallen (`showsSwarm`). While a focus session or a breather runs,
 * the panel's box holds the session view instead (`SessionView`, #370): the
 * clock and what the session has taken, built and lost, with no control in
 * it. In the bivouac the panel is the bivouac's, the royal jelly it spends
 * over it.
 */
import { Fragment } from 'preact';
import type { Signal } from '@preact/signals';
import { inBivouac, showsSwarm, type Action, type BuildingKind, type Disclosed, type GameState } from '../engine/engine';
import { Bees } from './Bees';
import { BivouacPanel } from './Bivouac';
import { Build } from './Build';
import { Front } from './Front';
import { SessionView } from './SessionView';
import { Strength } from './Strength';
import { Jelly, Swarm } from './Swarm';

/** One of the tending panel's groups. */
export type Group = 'bees' | 'front' | 'build' | 'strength';

/** The groups in the panel's order. */
export const GROUPS: readonly Group[] = ['bees', 'front', 'build', 'strength'];

export interface ColumnProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The kind the Build group has armed to place, or null. */
  armed: Signal<BuildingKind | null>;
  /** What the page has disclosed while it is open (`disclose`): a group once shown stays (honey spent below a price takes none away), and so does a control. UI state, never saved. */
  disclosed: ReadonlySet<Disclosed>;
}

export function Column({ state: s, dispatch, now, armed, disclosed }: ColumnProps) {
  const props = { state: s, dispatch, now };
  const groups: Record<Group, () => preact.JSX.Element | null> = {
    bees: () => <Bees {...props} nursing={disclosed.has('nurses')} />,
    front: () => <Front {...props} champions={disclosed.has('champions')} wax={disclosed.has('wax')} />,
    build: () => (disclosed.has('buildings') ? <Build {...props} armed={armed} /> : null),
    strength: () => (disclosed.has('strength') ? <Strength {...props} /> : null),
  };
  return (
    <div class="column">
      <div class="deck">
        {inBivouac(s) ? (
          <div class="panel">
            {/* What the bivouac spends, over its panel. */}
            <p class="swarm-row bivouac-jelly">
              <Jelly state={s} />
            </p>
            <BivouacPanel {...props} />
          </div>
        ) : s.session.mode !== 'tending' ? (
          <div class="panel session-view" data-mode={s.session.mode}>
            <SessionView state={s} disclosed={disclosed} />
          </div>
        ) : (
          <div class="panel">
            {GROUPS.map((group) => (
              <Fragment key={group}>{groups[group]()}</Fragment>
            ))}
            {showsSwarm(s) && <Swarm {...props} />}
          </div>
        )}
      </div>
    </div>
  );
}
