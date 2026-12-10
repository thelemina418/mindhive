/**
 * The hive screen's column (#301, #322): one fixed column at the right of the
 * map (under it on a phone), holding the tending panel (#323 moved the
 * Inspector out to the frame): one box that scrolls inside itself,
 * holding three headed sections, `Orders`, `Buildings`, `Strength`, in that
 * order, and under them `Swarm`. The panel opens with the orders; Buildings appears when the buildings section would
 * (`showsBuildings`), Strength when strength would (`showsStrength`), each in
 * its place in the order, so a section appears once and never moves after
 * (philosophy, Disclosure). No section collapses. Swarm comes once any shell
 * has fallen (`showsSwarm`). Every section stays viewable in every mode;
 * outside tending each draws its controls disabled. The honesty and return
 * reports cover the column while one is owed, so the map never moves for them
 * and stays in view beside them (DESIGN.md, The No-Shift Rule).
 * In the bivouac the panel is the bivouac's.
 */
import { Fragment } from 'preact';
import type { Signal } from '@preact/signals';
import { inBivouac, showsBuildings, showsStrength, showsSwarm, type Action, type BuildingKind, type GameState } from '../engine/engine';
import { BivouacPanel } from './Bivouac';
import { Buildings } from './Buildings';
import { Orders } from './Orders';
import { Reports } from './ReturnReport';
import { Strength } from './Strength';
import { Swarm } from './Swarm';

/** One of the tending panel's sections. */
export type Section = 'orders' | 'buildings' | 'strength';

/** The sections in the panel's order. */
export const SECTIONS: readonly Section[] = ['orders', 'buildings', 'strength'];

/** The sections the state discloses now: Orders always, Buildings with the buildings section, Strength with strength. */
export function sectionsShown(state: GameState): Section[] {
  return SECTIONS.filter((section) => section === 'orders' || (section === 'buildings' ? showsBuildings(state) : showsStrength(state)));
}

export interface ColumnProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The kind the buildings section has armed to place, or null. */
  armed: Signal<BuildingKind | null>;
  /** The sections disclosed while the page is open, added to as the state discloses more: a section once shown stays (honey spent below a price takes none away). UI state, never saved. */
  disclosed: Set<Section>;
}

export function Column({ state: s, dispatch, now, armed, disclosed }: ColumnProps) {
  for (const section of sectionsShown(s)) disclosed.add(section);
  const props = { state: s, dispatch, now };
  const sections: Record<Section, () => preact.JSX.Element> = { orders: () => <Orders {...props} />, buildings: () => <Buildings {...props} armed={armed} />, strength: () => <Strength {...props} /> };
  return (
    <div class="column">
      <div class="deck">
        {inBivouac(s) ? (
          <div class="panel">
            <BivouacPanel {...props} />
          </div>
        ) : (
          <div class="panel">
            {SECTIONS.filter((section) => disclosed.has(section)).map((section) => (
              <Fragment key={section}>{sections[section]()}</Fragment>
            ))}
            {showsSwarm(s) && <Swarm {...props} />}
          </div>
        )}
      </div>
      <Reports state={s} dispatch={dispatch} now={now} />
    </div>
  );
}
