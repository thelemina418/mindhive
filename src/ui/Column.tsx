/**
 * The hive screen's column (#301): one fixed column at the right of the map
 * (under it on a phone). The Inspector at the top at its fixed height, and
 * beneath it one panel switched by tabs, `Orders · Strength · Buildings`.
 * The column opens with the Inspector and the orders; Buildings appears when
 * the buildings panel would (`showsBuildings`), Strength when strength would
 * (`showsStrength`), each in its own fixed slot of the strip, so a tab
 * appears once and never moves after (philosophy, Disclosure). While only the
 * orders are disclosed the strip is empty: one tab is not a choice. The tabs
 * stay viewable in every mode; outside tending each panel draws its controls
 * disabled. The honesty and return reports cover the column while one is
 * owed, so the map never moves for them and stays in view beside them
 * (DESIGN.md, The No-Shift Rule).
 * In the bivouac the panel is the bivouac's, and the strip stays empty.
 */
import type { Signal } from '@preact/signals';
import { inBivouac, showsBuildings, showsStrength, type Action, type BuildingKind, type GameState } from '../engine/engine';
import { BivouacPanel } from './Bivouac';
import { Buildings } from './Buildings';
import { Inspector } from './Inspector';
import { Orders } from './Orders';
import { Reports } from './ReturnReport';
import { Strength } from './Strength';

/** One of the column's panels. */
export type Tab = 'orders' | 'strength' | 'buildings';

/** The tabs in their slots' order, each with its name. */
export const TABS: readonly { readonly tab: Tab; readonly name: string }[] = [
  { tab: 'orders', name: 'Orders' },
  { tab: 'strength', name: 'Strength' },
  { tab: 'buildings', name: 'Buildings' },
];

/** The tabs the state discloses now: Orders always, Buildings with the buildings panel, Strength with strength. */
export function tabsShown(state: GameState): Tab[] {
  return TABS.map(({ tab }) => tab).filter((tab) => tab === 'orders' || (tab === 'buildings' ? showsBuildings(state) : showsStrength(state)));
}

export interface ColumnProps {
  state: GameState;
  dispatch: (action: Action) => void;
  now: () => number;
  selected: Signal<string | null>;
  /** The cell a mouse points at on the map: the Inspector previews it over the one selected (#302). */
  pointed: Signal<string | null>;
  /** The cell whose building or site `Move` has armed, or null. */
  moving: Signal<string | null>;
  /** The kind the buildings panel has armed to place, or null. */
  armed: Signal<BuildingKind | null>;
  /** The tab on show: UI state, never saved. */
  tab: Signal<Tab>;
  /** The tabs disclosed while the page is open, added to as the state discloses more: a tab once shown stays (honey spent below a price takes none away). */
  disclosed: Set<Tab>;
}

export function Column({ state: s, dispatch, now, selected, pointed, moving, armed, tab, disclosed }: ColumnProps) {
  for (const t of tabsShown(s)) disclosed.add(t);
  const bivouac = inBivouac(s);
  const shown = disclosed.has(tab.value) ? tab.value : 'orders';
  const props = { state: s, dispatch, now };
  // Every disclosed panel is drawn, the ones not on show hidden, so each keeps its place and its state.
  const panels: Record<Tab, () => preact.JSX.Element> = { orders: () => <Orders {...props} />, strength: () => <Strength {...props} />, buildings: () => <Buildings {...props} armed={armed} /> };
  const tabbed = !bivouac && disclosed.size > 1;
  return (
    <div class="column">
      <Inspector state={s} cell={pointed.value ?? selected.value} dispatch={dispatch} now={now} moving={moving} />
      <div class="deck">
        <div class="tabs" role="tablist" aria-label="Panels">
          {tabbed &&
            TABS.map(({ tab: t, name }) =>
              disclosed.has(t) ? (
                <button key={t} type="button" role="tab" id={`tab-${t}`} aria-selected={shown === t} aria-controls={`panel-${t}`} onClick={() => (tab.value = t)}>
                  {name}
                </button>
              ) : (
                <span key={t} class="tab-slot" aria-hidden="true" />
              ),
            )}
        </div>
        {bivouac ? (
          <div class="panel">
            <BivouacPanel {...props} />
          </div>
        ) : (
          TABS.filter(({ tab: t }) => disclosed.has(t)).map(({ tab: t }) => (
            <div key={t} class="panel" id={`panel-${t}`} role={tabbed ? 'tabpanel' : undefined} aria-labelledby={tabbed ? `tab-${t}` : undefined} hidden={shown !== t}>
              {panels[t]()}
            </div>
          ))
        )}
      </div>
      <Reports state={s} dispatch={dispatch} now={now} />
    </div>
  );
}
