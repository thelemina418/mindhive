/**
 * The hive screen's column (#301, #322): one fixed column at the right of the
 * map (under it on a phone), holding the tending panel (#323 moved the
 * Inspector out to the frame): one box that scrolls inside itself,
 * holding headed sections, `Orders`, `Wax`, `Buildings`, `Strength`, in that
 * order, and under them `Swarm`. The panel opens with the orders; the others
 * and the controls within them (the nurses' rows, the champions' line) show
 * once the page has disclosed them (`disclose`, #346), each in its place in
 * the order, so a section appears once and never moves after (philosophy,
 * Disclosure). No section collapses. Swarm comes once any shell
 * has fallen (`showsSwarm`). Every section stays viewable in every mode;
 * outside tending each draws its controls disabled. The honesty and return
 * reports are a modal over the whole screen (#324), not part of the column.
 * In the bivouac the panel is the bivouac's.
 */
import { Fragment } from 'preact';
import type { Signal } from '@preact/signals';
import { inBivouac, showsSwarm, type Action, type BuildingKind, type Disclosed, type GameState } from '../engine/engine';
import { BivouacPanel } from './Bivouac';
import { Buildings } from './Buildings';
import { Orders } from './Orders';
import { Strength } from './Strength';
import { Swarm } from './Swarm';
import { Wax } from './Wax';

/** One of the tending panel's sections. */
export type Section = 'orders' | 'wax' | 'buildings' | 'strength';

/** The sections in the panel's order. */
export const SECTIONS: readonly Section[] = ['orders', 'wax', 'buildings', 'strength'];

export interface ColumnProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The kind the buildings section has armed to place, or null. */
  armed: Signal<BuildingKind | null>;
  /** What the page has disclosed while it is open (`disclose`): a section once shown stays (honey spent below a price takes none away), and so does a control. UI state, never saved. */
  disclosed: ReadonlySet<Disclosed>;
}

export function Column({ state: s, dispatch, now, armed, disclosed }: ColumnProps) {
  const props = { state: s, dispatch, now };
  const sections: Record<Section, () => preact.JSX.Element> = {
    orders: () => <Orders {...props} nursing={disclosed.has('nurses')} />,
    wax: () => <Wax {...props} />,
    buildings: () => <Buildings {...props} armed={armed} champions={disclosed.has('champions')} />,
    strength: () => <Strength {...props} />,
  };
  return (
    <div class="column">
      <div class="deck">
        {inBivouac(s) ? (
          <div class="panel">
            <BivouacPanel {...props} />
          </div>
        ) : (
          <div class="panel">
            {SECTIONS.filter((section) => section === 'orders' || disclosed.has(section)).map((section) => (
              <Fragment key={section}>{sections[section]()}</Fragment>
            ))}
            {showsSwarm(s) && <Swarm {...props} />}
          </div>
        )}
      </div>
    </div>
  );
}
