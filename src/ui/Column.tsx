/**
 * The hive screen's column (#301, #322; ADR 0024, #368): one fixed column at
 * the right of the map (under it on a phone), holding the tending panel in
 * five groups, in this order: `Bees` (the mix, and the next bee), `Honey`
 * (what is kept, what goes to wax and what the ground could make, and the
 * deposits with their combs; #477),
 * `Buildings` (spec 09, The panel: a building's levels, its caste and what is
 * wanted of it) and `Front` (the aim,
 * with the beeline in it, and the shell's unrest on a shell
 * that sends surges), and `Hero` (who leads the hive and its Hero
 * abilities, once a first shell has fallen; #537), each under a rule and a caption; at its foot the
 * Swarm line, where the next swarm goes, with Swarm once any shell has
 * fallen. The first four are there
 * from the first screen; the unrest shows once the page has disclosed them
 * (`disclose`, #346), at the panel's end, so nothing appears twice or moves
 * after (philosophy, Disclosure). No group collapses, and at
 * 1280×800 an ordinary tending needs no scrolling. While a focus session or a breather runs
 * the panel is the same panel (ADR 0025, Focus keeps the panel; #386): the
 * same groups in the same places, their controls gone and their room kept,
 * their bars, counts and chosen values live, so nothing in it moves when a
 * session begins or ends. The next attempt is planned on the Tree, a page of
 * its own (`TreePage`).
 * The panel and the map point at each other (#369; `pointing.ts`,
 * `PanelRows.tsx`): a row pointed at or focused rings its cells on the map,
 * and the rows that act on the selected cell are ringed here.
 */
import { Fragment } from 'preact';
import type { Signal } from '@preact/signals';
import type { Action, Disclosed, GameState, HeroId } from '../engine/engine';
import type { Num } from '../engine/num';
import { Bees } from './Bees';
import { ringedRows, RingedRows, rowPointing } from './PanelRows';
import { usePointing, type Pointing } from './pointing';
import { Buildings } from './Buildings';
import { Front } from './Front';
import { HeroGroup } from './HeroGroup';
import { HoneyGroup } from './HoneyGroup';
import { Swarm } from './Swarm';

/** One of the tending panel's groups. */
export type Group = 'bees' | 'honey' | 'buildings' | 'front' | 'hero';

/** The groups in the panel's order. */
export const GROUPS: readonly Group[] = ['bees', 'honey', 'buildings', 'front', 'hero'];

export interface ColumnProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The honey between the hive's steps, while it plays; the state's when not given. */
  honey?: Num | undefined;
  /** What the page has disclosed while it is open (`disclose`): a row once shown stays. UI state, never saved. */
  disclosed: ReadonlySet<Disclosed>;
  /** What is pointed at (`pointing.ts`): a row pointed at or focused rings its cells on the map. The column's own when not given. */
  pointing?: Pointing;
  /** The cell selected on the map, or null: the rows that act on it are ringed. */
  selected?: Signal<string | null>;
  /** Opens the Hero's sheet (`HeroSheet.tsx`). */
  onHero?: ((hero: HeroId) => void) | undefined;
}

export function Column({ state: s, honey = s.honey, dispatch, now, disclosed, pointing, selected, onHero }: ColumnProps) {
  const props = { state: s, dispatch, now };
  const own = usePointing();
  const at = pointing ?? own;
  const cell = selected?.value ?? null;
  const groups: Record<Group, () => preact.JSX.Element | null> = {
    bees: () => <Bees state={s} dispatch={dispatch} now={now} />,
    honey: () => <HoneyGroup {...props} />,
    buildings: () => <Buildings {...props} honey={honey} />,
    front: () => <Front {...props} wax={disclosed.has('wax')} />,
    hero: () => <HeroGroup {...props} cell={cell} onHero={onHero} />,
  };
  return (
    <div class="column">
      <div class="deck">
        <div class="panel" data-mode={s.session.mode} {...rowPointing(at)}>
          <RingedRows value={ringedRows(s, at, cell)}>
            {GROUPS.map((group) => (
              <Fragment key={group}>{groups[group]()}</Fragment>
            ))}
          </RingedRows>
          <Swarm {...props} />
        </div>
      </div>
    </div>
  );
}
