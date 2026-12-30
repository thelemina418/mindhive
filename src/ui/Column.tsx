/**
 * The hive screen's column (#301, #322; ADR 0024, #368): one fixed column at
 * the right of the map (under it on a phone), holding the tending panel in
 * its groups, in this order: this hive, the Hero who leads it set against the
 * shell it attempts, with its Hero abilities under them and no heading, once
 * a first shell has fallen (#537, #555, #579); `Bees` (the
 * mix, and the next bee); `Honey` (what is kept, what goes to wax and what
 * the ground could make, and the deposits with their combs; #477);
 * and `Buildings` (spec 09, The panel: a building's levels, its caste and what is
 * wanted of it). The Works are on a rail beside the map (`WorksRail.tsx`, #583). The swarm is on the Tree alone (#577). The front, its aim and the shell's
 * unrest are over the map (`Watch`). No group collapses, and at
 * 1280×800 an ordinary tending needs no scrolling. While a focus session or a breather runs
 * the panel is the same panel (ADR 0025, Focus keeps the panel; #386): the
 * same groups in the same places, their controls gone and their room kept,
 * their bars, counts and chosen values live, so nothing in it moves when a
 * session begins or ends. The next attempt is planned on the Tree, a page of
 * its own (`TreePage`).
 * The panel and the map point at each other (#369; `pointing.ts`,
 * `PanelRows.tsx`): a row pointed at or focused rings its cells on the map,
 * and the rows that act on the selected cell are ringed here.
 * A new game's column comes in stages (`stageOf`; #668), with the tutorial's first cards in it.
 */
import { Fragment } from 'preact';
import type { Signal } from '@preact/signals';
import { stageOf, type Action, type CardId, type GameState, type HeroId, type Stage } from '../engine/engine';
import type { Num } from '../engine/num';
import { Bees } from './Bees';
import { ringedRows, RingedRows, rowPointing } from './PanelRows';
import { usePointing, type Pointing } from './pointing';
import { Buildings } from './Buildings';
import { HeroGroup } from './HeroGroup';
import { HoneyGroup } from './HoneyGroup';
import { Card, standsBeside } from './Card';
import { phone } from './phone';

/** One of the tending panel's groups. */
export type Group = 'hero' | 'bees' | 'honey' | 'buildings';

/** The groups in the panel's order. */
export const GROUPS: readonly Group[] = ['hero', 'bees', 'honey', 'buildings'];

/** Those there are before a new game's first session, in it, and from its end (#668). The last of them comes last, so none moves another. */
const GROUPS_AT: Readonly<Record<Stage, readonly Group[]>> = { first: [], playing: ['bees', 'honey'], all: GROUPS };

export interface ColumnProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The honey between the hive's steps, while it plays; the state's when not given. */
  honey?: Num | undefined;
  /** What is pointed at (`pointing.ts`): a row pointed at or focused rings its cells on the map. The column's own when not given. */
  pointing?: Pointing;
  /** The cell selected on the map, or null: the rows that act on it are ringed. */
  selected?: Signal<string | null>;
  /** The tutorial's card shown now, or null: under the panel where it stands there (`standsBeside`). */
  card?: CardId | null;
  /** Opens the Hero's sheet (`HeroSheet.tsx`). */
  onHero?: ((hero: HeroId) => void) | undefined;
}

export function Column({ state: s, honey = s.honey, dispatch, now, pointing, selected, card = null, onHero }: ColumnProps) {
  const stage = stageOf(s);
  const props = { state: s, dispatch, now };
  const own = usePointing();
  const at = pointing ?? own;
  const cell = selected?.value ?? null;
  const groups: Record<Group, () => preact.JSX.Element | null> = {
    bees: () => <Bees state={s} dispatch={dispatch} now={now} />,
    honey: () => <HoneyGroup {...props} />,
    buildings: () => <Buildings {...props} honey={honey} />,
    hero: () => <HeroGroup {...props} cell={cell} onHero={onHero} />,
  };
  return (
    // On a phone the map's half is put away behind it, so it is what the page is about (#640).
    <div class="column" role={phone.value ? 'main' : undefined} aria-label={phone.value ? 'Hive' : undefined}>
      {stage === 'first' && card !== null && <Card state={s} card={card} beside />}
      <div class="deck">
        <div class="panel" data-mode={s.session.mode} {...rowPointing(at)}>
          <RingedRows value={ringedRows(s, at, cell)}>
            {GROUPS_AT[stage].map((group) => (
              <Fragment key={group}>{groups[group]()}</Fragment>
            ))}
          </RingedRows>
          {stage !== 'first' && card !== null && standsBeside(card, stage) && <Card state={s} card={card} beside />}
        </div>
      </div>
    </div>
  );
}
