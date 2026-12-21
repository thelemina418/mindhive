import { useSignal, type ReadonlySignal, type Signal } from '@preact/signals';
import { useEffect, useLayoutEffect, useRef } from 'preact/hooks';
import { goal, hasUnseen, permits, showsSwarm, waitsFor, showsBeganAgain, showsCarried, showsOpening, type Action, type BuildingKind, type GameState, type HekateTable, type Intent } from '../engine/engine';
import type { Refusal } from '../save/store';
import { AlmanacView } from './Almanac';
import { ledgerLines } from './inspect';
import { cancelPick, clickCell, disarmOnEscape, Inspector, type Charm, type Picks } from './Inspector';
import { sender } from './send';
import { ShellMap } from './ShellMap';
import { traceOver, tracesFrom, type Tracing } from './tracing';
import { carryFrom } from './carrying';
import { FIT, type Viewport } from './viewport';
import { pointedCell, usePointing } from './pointing';
import { localDayKey } from './host';
import { SaveControls } from './SaveControls';
import { Settings } from './Settings';
import { SessionBar } from './SessionBar';
import { Named, SessionLine } from './SessionLine';
import { happen, type Happenings } from './happenings';
import { Reports } from './ReturnReport';
import { Opening } from './Opening';
import { Carried } from './Carried';
import { BegunAgain } from './BegunAgain';
import { Grimoire, type Page } from './Grimoire';
import { Column } from './Column';
import { TreePage } from './Tree';
import { disclose, pageDisclosure } from './disclosure';
import { Hekate } from './Hekate';
import { MixStrip } from './MixBar';
import { PlanetRow } from './PlanetRow';
import { BeginFocusDialog, type BeginDraft } from './BeginFocusDialog';
import { drawSheet } from './sheet';

/** The screen shown: the hive, or the Tree, the Almanac or the Grimoire once disclosed. */
export type View = 'hive' | 'tree' | 'almanac' | 'grimoire';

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
 * when a save arrived already holding an option (spec 07). The top strip
 * (ADR 0024; #368) holds only the honey with its rate, the bee count, the
 * Goal, the screens once the Almanac is disclosed (spec 03), and, over the
 * panel's column, the session's control (`SessionBar`). Under it the hive
 * screen's frame: the map at the left, and under the map, in a band the map
 * never reaches, the Inspector's one fixed block (Hekate's lines in it while
 * it is blank, #346) and the planet row once a planet grants an option (spec
 * 07); at the right the tending panel in its four groups (`Column`). The
 * caste breakdown is the panel's Bees group, the front's word heads its Front
 * group, and Royal jelly stands with Swarm at its foot. The honesty and
 * return reports, while owed, are a modal over the whole screen on every
 * screen (#324). The Almanac holds the save controls and the Settings, and
 * the Grimoire comes with it, and from the first defeat the Tree, where the next attempt is
 * planned in any tending (spec 06, Between shells; ADR 0027). In focus and a breather the hive is on screen, the map where it
 * was: the panel is the tending panel with its controls gone (ADR 0025;
 * #386), the screen's one clock is the session's control's, and the
 * session's line along the map's foot fills. The caste mix is a small bar
 * under the bee count at all times (`MixStrip`). A breather is a mode of the session's control,
 * not a screen.
 */
export function App({ state, dispatch, now, wall = now, view, selected, saves, hekate }: AppProps) {
  const s = state.value;
  // The Begin focus sheet's draft while it is open: UI state, never saved.
  const begin = useSignal<BeginDraft | null>(null);
  // The Grimoire's section opened and the entry linked to: UI state, never saved.
  const grimoireSection = useSignal<string | null>(null);
  const entry = useSignal<Page | null>(null);
  // The sheet the player picked, on every screen, the Opening included; before the paint, so a picked sheet never shows the system's first.
  useLayoutEffect(() => drawSheet(s.sheet, document.documentElement), [s.sheet]);
  // The building or site a `Move` has armed to move, while the next click on the map waits, and the kind the buildings section has armed to place: UI state, never saved.
  const moving = useSignal<string | null>(null);
  const armed = useSignal<BuildingKind | null>(null);
  // The talisman armed to place (the planet row) or to move (the Inspector's `Move`): UI state, never saved.
  const charm = useSignal<Charm | null>(null);
  const picks: Picks = { armed, moving, charm };
  // The map's pan and zoom, kept across views and modes: view state, never saved, never a tending action.
  const viewport = useSignal<Viewport>(FIT);
  // The cell a tick on the session's line points to, while it is pointed at, focused or pinned (#400): UI state, never saved.
  const tickCell = useSignal<string | null>(null);
  // A drag drawing the beeline, while it is drawn: UI state, never saved.
  const tracing = useSignal<Tracing | null>(null);
  // What is pointed at, on the map or in the panel, by the mouse or by keyboard focus (#369): a cell is previewed in the Inspector over the one selected (#302). UI state, never saved.
  const pointing = usePointing();
  // A new map (a swarm, a save imported) has none of the old one's cells: whatever named one is let go before anything reads it, or the Inspector would be handed a cell that isn't there.
  const ground = useRef(s.map.seed);
  if (ground.current !== s.map.seed) {
    ground.current = s.map.seed;
    selected.value = tickCell.value = moving.value = charm.value = null;
    pointing.mouse.value = pointing.keys.value = null;
  }
  // What the page has disclosed while it is open, and Hekate's lines met and heard (#346): a section or control appears once and stays in its place. UI state, never saved.
  const page = useRef(pageDisclosure(s));
  // The last cell worth naming that changed hands (ADR 0025): UI state, never saved. The line's ticks are read from the save.
  const happened = useRef<Happenings | null>(null);
  const happenings = (happened.current = happen(happened.current, s, wall()));
  const pickArmed = moving.value !== null;
  useEffect(() => (pickArmed ? cancelPick(document, moving) : undefined), [pickArmed, moving]);
  const anyArmed = pickArmed || armed.value !== null || charm.value !== null;
  useEffect(() => (anyArmed ? disarmOnEscape(document, { armed, moving, charm }) : undefined), [anyArmed, armed, moving, charm]);
  // Placement waits for tending: a kind armed is disarmed as focus or a breather begins.
  const placing = waitsFor(s, 'place') === null;
  useEffect(() => {
    if (!placing) armed.value = charm.value = null;
  }, [placing, armed, charm]);
  const send = sender(s, dispatch, now);
  // Viewing is never locked by the mode of play: once disclosed, each view opens in tending, focus and a breather alike. Only the hive's decisions wait, each control drawn disabled in its own view.
  const almanac = showsAlmanac(s);
  // The Tree from the first defeat, where the next attempt is planned (spec 06, Between shells).
  const tree = showsSwarm(s);
  const screen = !almanac || (view.value === 'tree' && !tree) ? 'hive' : view.value;
  const ledger = ledgerLines(s);
  if (showsOpening(s)) return <Opening dispatch={dispatch} now={now} />;
  if (showsCarried(s)) return <Carried state={s} dispatch={dispatch} now={now} />;
  if (showsBeganAgain(s)) return <BegunAgain state={s} dispatch={dispatch} now={now} />;
  const lines = disclose(page.current, s, hekate);
  // The cell the Inspector reads; with none, its blank block is where Hekate's lines are shown (#346).
  const inspected = pointedCell(pointing) ?? selected.value;
  return (
    // The hive screen never scrolls from 768×600 (frame.css); the Almanac and the Grimoire scroll as pages.
    <div class="screen" data-frame={screen === 'hive' || undefined}>
      <header class="top">
        <div class="standing">
          {/* Fixed slots (The No-Shift Rule): each keeps its width as its number grows. They lead the strip, so the screens, disclosed after the first session, arrive at its end and move neither. */}
          <div class="ledgers">
            <p class="ledger" data-slot="honey">
              <span class="name">Honey</span>
              <span class="sep"> · </span>
              <span class="value">
                <span class="figure">{ledger.honey}</span> · <span class="rate">{ledger.rate}</span>
              </span>
            </p>
            <p class="ledger" data-slot="bees">
              <span class="name">Bees</span>
              <span class="sep"> · </span>
              <span class="value">
                <span class="figure">{ledger.bees}</span>
                {/* The hatching rate, as the honey's rate beside its figure (#407); its place kept while none hatches. */}
                {ledger.hatching !== null && (
                  <>
                    {' · '}
                    <span class="rate">{ledger.hatching}</span>
                  </>
                )}
                {/* The caste mix, under the count. */}
                <MixStrip state={s} />
              </span>
            </p>
          </div>
          <p class="goal">
            <span class="name">Goal</span>
            <span class="sep"> · </span>
            <span class="value">{goal(s)}</span>
          </p>
          {almanac && (
            <nav class="views" aria-label="Screens">
              <button type="button" aria-pressed={screen === 'hive'} onClick={() => (view.value = 'hive')}>
                Hive
              </button>
              {tree && (
                <button type="button" aria-pressed={screen === 'tree'} onClick={() => (view.value = 'tree')}>
                  Tree
                </button>
              )}
              <button type="button" aria-pressed={screen === 'almanac'} onClick={() => (view.value = 'almanac')}>
                Almanac
              </button>
              {/* The quiet dot while any entry is unread. */}
              <button type="button" aria-pressed={screen === 'grimoire'} data-unseen={hasUnseen(s) || undefined} onClick={() => (view.value = 'grimoire')}>
                Grimoire
              </button>
            </nav>
          )}
        </div>
        <SessionBar state={s} dispatch={dispatch} now={now} begin={begin} />
      </header>
      {screen === 'grimoire' ? (
        <>
          <Grimoire state={s} section={grimoireSection} entry={entry} dispatch={dispatch} now={now} />
        </>
      ) : screen === 'tree' ? (
        <TreePage state={s} dispatch={dispatch} now={now} />
      ) : screen === 'almanac' ? (
        <section class="almanac" aria-label="Almanac">
          <h2 class="visually-hidden">Almanac</h2>
          <AlmanacView state={s} dispatch={dispatch} now={now} localDay={localDayKey} />
          <SaveControls {...saves} locked={waitsFor(s, 'setPlan') !== null} />
          <Settings state={s} dispatch={dispatch} now={now} />
        </section>
      ) : (
        // The hive screen's frame (#301, #368): the map at the left with the Inspector's block in the band under it, the column its fixed width at the right.
        <div class="frame">
          <main class="hive">
            {/* In tending a drag carries a building or site to any cell that would take it (spec 04, Placement and sites), else a talisman to another held cell (spec 07, Talismans), or draws the beeline from the hive's ground across hers (spec 04, The beeline); a drag elsewhere pans. */}
            <ShellMap
              state={s}
              selected={selected}
              wall={wall}
              viewport={viewport}
              pointing={pointing}
              tickCell={tickCell}
              armed={armed.value}
              charmed={charm.value !== null}
              onCell={(key) => clickCell(s, key, picks, selected, dispatch, now)}
              carries={(key) => carryFrom(s, key) !== null}
              onCarry={(from, to) => {
                const move = carryFrom(s, from)?.(to);
                if (move === undefined || permits(s, move) !== true) return;
                send(move);
                selected.value = to;
              }}
              tracing={tracing.value}
              trace={{
                starts: (key) => tracesFrom(s, key),
                start: (key) => (tracing.value = { from: key, cells: [] }),
                over: (key) => tracing.value && (tracing.value = traceOver(s, tracing.value, key)),
                end: (letGo) => {
                  const drawn: Intent = { type: 'setBeeline', beeline: tracing.value?.cells ?? [] };
                  tracing.value = null;
                  if (letGo && permits(s, drawn) === true) send(drawn);
                },
              }}
            />
            {/* The session's line, along the map's foot in every mode (#370); CSS sets it over the map's own line. */}
            <SessionLine state={s} tickCell={tickCell} />
          </main>
          {/* The map's foot (#368): a band under the map, which the map's box stops short of, so no cell is ever under the Inspector. */}
          <div class="map-foot">
            {inspected === null && lines.length > 0 ? <Hekate lines={lines} /> : <Inspector state={s} cell={inspected} dispatch={dispatch} now={now} moving={moving} charm={charm} />}
            <PlanetRow state={s} selected={selected} charm={charm} />
            {/* A deposit, a demon or a heart taken or lost names itself here for a few seconds, beside the Inspector. */}
            <Named state={s} named={happenings.named} />
          </div>
          <Column state={s} dispatch={dispatch} now={now} armed={armed} disclosed={page.current.disclosed} pointing={pointing} selected={selected} />
        </div>
      )}
      {/* The honesty and return reports, while owed: one modal over the whole screen on every view (#324). */}
      <Reports state={s} dispatch={dispatch} now={now} />
      {/* The sheet that begins a session, while it is open: a modal over the whole screen on every view (#387). */}
      <BeginFocusDialog state={s} draft={begin} dispatch={dispatch} now={now} />
    </div>
  );
}
