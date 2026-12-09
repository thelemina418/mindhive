import { useSignal, type ReadonlySignal, type Signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { goal, hasUnseen, inBivouac, waitsFor, showsBuildPlan, showsCarried, showsOpening, showsStrength, type Action, type Concept, type GameState } from '../engine/engine';
import type { Refusal } from '../save/store';
import { AlmanacView } from './Almanac';
import { ledgerLines } from './inspect';
import { cancelPick, clickCell, Inspector } from './Inspector';
import { ShellMap } from './ShellMap';
import { FIT, type Viewport } from './viewport';
import { localDayKey } from './host';
import { SaveControls } from './SaveControls';
import { Settings } from './Settings';
import { SessionBar } from './SessionBar';
import { Reports } from './ReturnReport';
import { Opening } from './Opening';
import { Carried } from './Carried';
import { Grimoire } from './Grimoire';
import { Orders } from './Orders';
import { BuildPlan } from './BuildPlan';
import { Strength } from './Strength';
import { BivouacPanel } from './Bivouac';
import { PlanetRow } from './PlanetRow';
import { listenForSheetDismissal, type BeginDraft } from './BeginFocusDialog';

/** The view on screen: the hive, or the Almanac or the Grimoire once disclosed. */
export type View = 'hive' | 'almanac' | 'grimoire';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The wall clock (ms) the bees on the map move by; `now` when not given. Differs from `now` only under `?speed`. */
  wall?: () => number;
  view: Signal<View>;
  /** The cell clicked into the Inspector, a planet clicked in the planet row, or null. */
  selected: Signal<string | null>;
  saves: { exportText: () => string; importText: (text: string) => true | Refusal; clearSave: () => void };
}

/** Whether the Almanac and the Grimoire are disclosed: once the history holds an entry, an imported save's included. Habits alone do not disclose them. */
export const showsAlmanac = (s: GameState): boolean => s.history.length > 0;

/**
 * The screen, after the Opening has been seen once, and the carried plate
 * when a save arrived already holding an option (spec 07): the session bar, the
 * ledger with the Goal beneath it, the map of the hive and Lilith with the
 * orders beneath it (spec 04), the build plan once the first building can be
 * afforded, the strength panel once the first level can be (spec 05), and
 * the Inspector, empty until a cell is clicked, and the Almanac once disclosed,
 * with the save controls and the Settings in it, and the Grimoire with it
 * (spec 03, Disclosure), and the planet row once a planet grants an option
 * (spec 07). Between attempts the bivouac stands in for the
 * hive: the chosen shell's map drawn faint, and the bivouac's panel (spec 06). The save controls also
 * take a save exported from the game as built (ADR 0017). In focus the hive
 * is on screen, and every tending control is drawn disabled: the map, ledger
 * and Inspector stay live, and the views open as in tending. A breather is a
 * mode of the session bar, not a screen: the map stays live through it, as in
 * focus.
 */
export function App({ state, dispatch, now, wall = now, view, selected, saves }: AppProps) {
  const s = state.value;
  // The Begin focus sheet's draft while it is open: UI state, never saved.
  const begin = useSignal<BeginDraft | null>(null);
  // The Grimoire entry opened: UI state, never saved.
  const entry = useSignal<Concept | null>(null);
  useEffect(() => listenForSheetDismissal(document, begin), [begin]);
  // The building a `Move` has armed to move, while the next click on the map waits: UI state, never saved.
  const moving = useSignal<string | null>(null);
  // The map's pan and zoom, kept across views and modes: view state, never saved, never a tending action.
  const viewport = useSignal<Viewport>(FIT);
  const armed = moving.value !== null;
  useEffect(() => (armed ? cancelPick(document, moving) : undefined), [armed, moving]);
  // Viewing is never locked by the mode of play: once disclosed, each view opens in tending, focus and a breather alike. Only the hive's decisions wait, each control drawn disabled in its own view.
  const almanac = showsAlmanac(s);
  const screen = almanac ? view.value : 'hive';
  const ledger = ledgerLines(s);
  // The bivouac is between attempts: no honey, no bees and no front, only what is kept.
  const bivouac = inBivouac(s);
  if (showsOpening(s)) return <Opening dispatch={dispatch} now={now} />;
  if (showsCarried(s)) return <Carried state={s} dispatch={dispatch} now={now} />;
  return (
    <div class="screen">
      <SessionBar state={s} dispatch={dispatch} now={now} begin={begin} />
      <header class="top">
        <div class="standing">
          {/* Fixed slots (DESIGN.md, The No-Shift Rule): each keeps its width as its number grows, and Royal jelly, disclosed last, comes last, so its arrival moves no other. */}
          <div class="ledgers">
            {!bivouac && (
              <>
                <p class="ledger" data-slot="honey">
                  <span class="name">Honey</span> · <span class="value">{ledger.honey}</span>
                </p>
                <p class="ledger" data-slot="bees">
                  <span class="name">Bees</span> · <span class="value">{ledger.bees}</span>
                </p>
                <p class="ledger" data-slot="front">
                  <span class="value">{ledger.front}</span>
                </p>
              </>
            )}
            {ledger.jelly !== null && (
              <p class="ledger" data-slot="jelly">
                <span class="name">Royal jelly</span> · <span class="value">{ledger.jelly}</span>
              </p>
            )}
          </div>
          <p class="goal">{goal(s)}</p>
        </div>
        <PlanetRow state={s} selected={selected} />
        {almanac && (
          <nav class="views" aria-label="Views">
            <button type="button" aria-pressed={screen === 'hive'} onClick={() => (view.value = 'hive')}>
              Hive
            </button>
            <button type="button" aria-pressed={screen === 'almanac'} onClick={() => (view.value = 'almanac')}>
              Almanac
            </button>
            {/* The quiet dot while any entry is unread. */}
            <button type="button" aria-pressed={screen === 'grimoire'} data-unseen={hasUnseen(s) || undefined} onClick={() => (view.value = 'grimoire')}>
              Grimoire
            </button>
          </nav>
        )}
      </header>
      <Reports state={s} dispatch={dispatch} now={now} />
      {screen === 'grimoire' ? (
        <Grimoire state={s} entry={entry} dispatch={dispatch} now={now} />
      ) : screen === 'almanac' ? (
        <section class="almanac" aria-label="Almanac">
          <h2 class="visually-hidden">Almanac</h2>
          <AlmanacView state={s} dispatch={dispatch} now={now} localDay={localDayKey} />
          <SaveControls {...saves} locked={waitsFor(s, 'setPlan') !== null} />
          <Settings state={s} dispatch={dispatch} now={now} />
        </section>
      ) : bivouac ? (
        <main class="hive" data-bivouac="true">
          <ShellMap state={s} selected={selected} wall={wall} viewport={viewport} faint />
          <BivouacPanel state={s} dispatch={dispatch} now={now} />
          <Inspector state={s} cell={selected.value} dispatch={dispatch} now={now} moving={moving} />
        </main>
      ) : (
        <main class="hive">
          <ShellMap state={s} selected={selected} wall={wall} viewport={viewport} onCell={(key) => clickCell(s, key, moving, selected, dispatch, now)} />
          {/* The panels under the map, in one slot of fixed height that scrolls inside itself, so a panel disclosed takes nothing from the map (DESIGN.md, The No-Shift Rule). */}
          <div class="panels">
            <Orders state={s} dispatch={dispatch} now={now} />
            {showsBuildPlan(s) && <BuildPlan state={s} dispatch={dispatch} now={now} />}
            {showsStrength(s) && <Strength state={s} dispatch={dispatch} now={now} />}
          </div>
          <Inspector state={s} cell={selected.value} dispatch={dispatch} now={now} moving={moving} />
        </main>
      )}
    </div>
  );
}
