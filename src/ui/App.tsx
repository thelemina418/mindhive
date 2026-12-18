import { useSignal, type ReadonlySignal, type Signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { goal, hasUnseen, inBivouac, permits, waitsFor, showsBeganAgain, showsCarried, showsOpening, type Action, type BuildingKind, type GameState, type HekateTable } from '../engine/engine';
import type { Refusal } from '../save/store';
import { AlmanacView } from './Almanac';
import { ledgerLines } from './inspect';
import { cancelPick, clickCell, disarmOnEscape, Inspector, type Picks } from './Inspector';
import { sender } from './send';
import { ShellMap } from './ShellMap';
import { FIT, type Viewport } from './viewport';
import { localDayKey } from './host';
import { SaveControls } from './SaveControls';
import { Settings } from './Settings';
import { SessionBar } from './SessionBar';
import { Reports } from './ReturnReport';
import { Opening } from './Opening';
import { Carried } from './Carried';
import { BegunAgain } from './BegunAgain';
import { Grimoire, type Page } from './Grimoire';
import { Column } from './Column';
import { disclose, pageDisclosure } from './disclosure';
import { Hekate } from './Hekate';
import { PlanetRow } from './PlanetRow';
import { listenForSheetDismissal, type BeginDraft } from './BeginFocusDialog';
import { drawSheet } from './sheet';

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
  /** Hekate's lines by topic: `HEKATE_LINES` unless a test names its own. */
  hekate?: HekateTable | undefined;
}

/** Whether the Almanac and the Grimoire are disclosed: once the history holds an entry, an imported save's included. Habits alone do not disclose them. */
export const showsAlmanac = (s: GameState): boolean => s.history.length > 0;

/**
 * The screen, after the Opening has been seen once, and the carried plate
 * when a save arrived already holding an option (spec 07): the session bar,
 * the ledger strip (the ledger with the Goal beneath it, the planet row once
 * a planet grants an option, spec 07, and the views once the Almanac is
 * disclosed, spec 03), then the hive screen's frame (#301): the map of the
 * hive and Lilith at the left, and the column at the right, the Inspector
 * a strip over both (#323; under the map on a phone), and the column the
 * tending panel: the orders first (spec 04), then the buildings
 * and strength sections as each is disclosed, and Swarm once a shell has
 * fallen (`Column`, #322). The honesty and return reports, while owed, are a
 * modal over the whole screen on every view (#324). The Almanac holds the save controls and the Settings, and
 * the Grimoire comes with it. Between attempts the bivouac keeps the frame:
 * the chosen shell's map drawn faint, and the bivouac's panel in the
 * column (spec 06). The save controls also take a save exported from the
 * game as built (ADR 0017). In focus the hive is on screen, and every
 * tending control is drawn disabled: the map, ledger, Inspector and tending
 * panel stay live, and the views open as in tending. A breather is a mode of the
 * session bar, not a screen: the map stays live through it, as in focus.
 */
export function App({ state, dispatch, now, wall = now, view, selected, saves, hekate }: AppProps) {
  const s = state.value;
  // The Begin focus sheet's draft while it is open: UI state, never saved.
  const begin = useSignal<BeginDraft | null>(null);
  // The Grimoire entry opened: UI state, never saved.
  const entry = useSignal<Page | null>(null);
  useEffect(() => listenForSheetDismissal(document, begin), [begin]);
  // The sheet the player picked, on every screen, the Opening included; before the paint, so a picked sheet never shows the system's first.
  useLayoutEffect(() => drawSheet(s.sheet, document.documentElement), [s.sheet]);
  // The building or site a `Move` has armed to move, while the next click on the map waits, and the kind the buildings section has armed to place: UI state, never saved.
  const moving = useSignal<string | null>(null);
  const armed = useSignal<BuildingKind | null>(null);
  const picks: Picks = { armed, moving };
  // The map's pan and zoom, kept across views and modes: view state, never saved, never a tending action.
  const viewport = useSignal<Viewport>(FIT);
  // The cell a mouse points at on the map, previewed in the Inspector over the one selected (#302): UI state, never saved.
  const pointed = useSignal<string | null>(null);
  // What the page has disclosed while it is open, and Hekate's lines met and heard (#346): a section or control appears once and stays in its place. UI state, never saved.
  const page = useRef(pageDisclosure(s));
  const pickArmed = moving.value !== null;
  useEffect(() => (pickArmed ? cancelPick(document, moving) : undefined), [pickArmed, moving]);
  const anyArmed = pickArmed || armed.value !== null;
  useEffect(() => (anyArmed ? disarmOnEscape(document, { armed, moving }) : undefined), [anyArmed, armed, moving]);
  // Placement waits for tending: a kind armed is disarmed as focus or a breather begins.
  const placing = waitsFor(s, 'place') === null;
  useEffect(() => {
    if (!placing) armed.value = null;
  }, [placing, armed]);
  const send = sender(s, dispatch, now);
  // Viewing is never locked by the mode of play: once disclosed, each view opens in tending, focus and a breather alike. Only the hive's decisions wait, each control drawn disabled in its own view.
  const almanac = showsAlmanac(s);
  const screen = almanac ? view.value : 'hive';
  const ledger = ledgerLines(s);
  // The bivouac is between attempts: no honey, no bees and no front, only what is kept.
  const bivouac = inBivouac(s);
  if (showsOpening(s)) return <Opening dispatch={dispatch} now={now} />;
  if (showsCarried(s)) return <Carried state={s} dispatch={dispatch} now={now} />;
  if (showsBeganAgain(s)) return <BegunAgain state={s} dispatch={dispatch} now={now} />;
  const lines = disclose(page.current, s, hekate);
  // The cell the Inspector reads; with none, its blank strip is where Hekate's lines are shown (#346).
  const inspected = pointed.value ?? selected.value;
  return (
    // The hive screen never scrolls from 768×600 (frame.css); the Almanac and the Grimoire scroll as pages.
    <div class="screen" data-frame={screen === 'hive' || undefined}>
      <SessionBar state={s} dispatch={dispatch} now={now} begin={begin} />
      <header class="top">
        <div class="standing">
          {/* Fixed slots (DESIGN.md, The No-Shift Rule): each keeps its width as its number grows, and Royal jelly, disclosed last, comes last, so its arrival moves no other. */}
          <div class="ledgers">
            {/* In the bivouac the three slots stay, empty, so Royal jelly keeps its place. */}
            <p class="ledger" data-slot="honey" aria-hidden={bivouac || undefined}>
              {!bivouac && (
                <>
                  <span class="name">Honey</span> · <span class="value">{ledger.honey}</span>
                </>
              )}
            </p>
            <p class="ledger" data-slot="bees" aria-hidden={bivouac || undefined}>
              {!bivouac && (
                <>
                  <span class="name">Bees</span> · <span class="value">{ledger.bees}</span>
                </>
              )}
            </p>
            <p class="ledger" data-slot="front" aria-hidden={bivouac || undefined}>
              {!bivouac && <span class="value">{ledger.front}</span>}
            </p>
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
      {screen === 'grimoire' ? (
        <>
          <Grimoire state={s} entry={entry} dispatch={dispatch} now={now} />
        </>
      ) : screen === 'almanac' ? (
        <section class="almanac" aria-label="Almanac">
          <h2 class="visually-hidden">Almanac</h2>
          <AlmanacView state={s} dispatch={dispatch} now={now} localDay={localDayKey} />
          <SaveControls {...saves} locked={waitsFor(s, 'setPlan') !== null} />
          <Settings state={s} dispatch={dispatch} now={now} />
        </section>
      ) : (
        // The hive screen's frame (#301): the Inspector's strip at the top, the map taking everything at the left beneath it, the column its fixed width at the right; the bivouac keeps the same frame.
        <div class="frame" data-bivouac={bivouac || undefined}>
          <main class="hive">
            {/* In tending a drag carries a building or site to any cell that would take it (spec 04, Placement and sites); a drag elsewhere pans. */}
            {bivouac ? (
              <ShellMap state={s} selected={selected} wall={wall} viewport={viewport} pointed={pointed} faint />
            ) : (
              <ShellMap
                state={s}
                selected={selected}
                wall={wall}
                viewport={viewport}
                pointed={pointed}
                armed={armed.value}
                onCell={(key) => clickCell(s, key, picks, selected, dispatch, now)}
                carries={(key) => Object.keys(s.map.cells).some((to) => permits(s, { type: 'moveBuilding', from: key, to }) === true)}
                onCarry={(from, to) => {
                  send({ type: 'moveBuilding', from, to });
                  selected.value = to;
                }}
              />
            )}
          </main>
          {/* The Inspector (#323): a strip beneath the ledger, over the map and the column; on a phone under the map. */}
          {inspected === null && lines.length > 0 && !bivouac ? <Hekate lines={lines} /> : <Inspector state={s} cell={inspected} dispatch={dispatch} now={now} moving={moving} />}
          <Column state={s} dispatch={dispatch} now={now} armed={armed} disclosed={page.current.disclosed} />
        </div>
      )}
      {/* The honesty and return reports, while owed: one modal over the whole screen on every view (#324). */}
      <Reports state={s} dispatch={dispatch} now={now} />
    </div>
  );
}
