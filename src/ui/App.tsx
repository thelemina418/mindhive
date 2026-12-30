import { useSignal, type ReadonlySignal, type Signal } from '@preact/signals';
import { useLayoutEffect, useMemo, useRef } from 'preact/hooks';
import { between, cardShown, goal, hallOwed, hasUnseen, stageOf, stepAhead, permits, secondTo, shellById, showsSwarm, takesOverNext, waitsFor, showsBeganAgain, showsCarried, showsOpening, storyOwed, within, type Action, type Concept, type GameState, type HeroId, type Intent, type WorkKind } from '../engine/engine';
import { writeNumbers } from '../engine/num';
import { AlmanacView } from './Almanac';
import { ledgerLines } from './inspect';
import { clickCell, Inspector } from './Inspector';
import { sender } from './send';
import { ShellMap } from './ShellMap';
import { traceOver, tracesFrom, type Tracing } from './tracing';
import { FIT, type Viewport } from './viewport';
import { pointedCell, usePointing } from './pointing';
import { localDayKey } from './host';
import type { Saves } from './SaveControls';
import { Settings } from './Settings';
import { SessionBar } from './SessionBar';
import { Gear } from './sessionArt';
import { Named, SessionLine } from './SessionLine';
import { happen, type Happenings } from './happenings';
import { Reports } from './ReturnReport';
import { Opening, Told } from './Story';
import { Carried } from './Carried';
import { BegunAgain } from './BegunAgain';
import { Grimoire } from './Grimoire';
import { ToPage } from './About';
import { Column } from './Column';
import { BeeMark, HoneyMark } from './goodsArt';
import { Jelly } from './Jelly';
import { CrossroadsPage } from './Crossroads';
import { Watch } from './Watch';
import { Moved } from './Moved';
import { Card, standsBeside } from './Card';
import { MixStrip } from './MixBar';
import { BeginFocusDialog, type BeginDraft } from './BeginFocusDialog';
import { drawSheet } from './sheet';
import { copyDue, noteCopy } from './copies';
import { HeroSheet } from './HeroSheet';
import { Joined } from './Joined';
import { Passage } from './Passage';
import { HiveKeys, toMap } from './HiveKeys';
import { ScreenKeys } from './ScreenKeys';
import { focusWorks, WorksRail } from './WorksRail';
import { WorkCard } from './WorkCard';
import { TakeDown } from './TakeDown';
import { cellsFor, type Held } from './heldWork';
import { HeldWork } from './HeldWork';

/** The screen shown: the hive, or the crossroads, the Almanac or the Grimoire once disclosed. */
export type View = 'hive' | 'crossroads' | 'almanac' | 'grimoire';

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  now: () => number;
  /** The wall clock (ms) the bees on the map move by; `now` when not given. Differs from `now` only under `?speed`. */
  wall?: () => number;
  view: Signal<View>;
  /** The cell clicked into the Inspector, or null. */
  selected: Signal<string | null>;
  saves: Saves;
}

/** Whether the Almanac and the Grimoire are disclosed: once the history holds an entry, an imported save's included. Habits alone do not disclose them. */
export const showsAlmanac = (s: GameState): boolean => s.history.length > 0;

/**
 * The screen, after the Opening has been seen once, and the carried plate
 * when a save arrived already holding a planet's level (spec 07). The top strip
 * (ADR 0024; #368) holds only the honey with its rate, the bee count, the
 * Goal, the screens once the Almanac is disclosed (spec 03), and, over the
 * panel's column, the session's control (`SessionBar`). Under it the hive
 * screen's frame: the map at the left, and under the map, in a band the map
 * never reaches, the Inspector's one fixed block (the tutorial's card in it
 * while no cell is read, #507); at the right the tending panel in its three groups (`Column`). The
 * caste breakdown is the panel's Bees group, the front's word and the shell's unrest
 * stand over the map (`Watch`), and the royal jelly is in the strip's ledger
 * beside the bees (#504). The honesty and
 * return reports, while owed, are a modal over the whole screen on every
 * screen (#324). The Almanac holds the save controls, and
 * the Grimoire comes with it. From the first defeat the crossroads, where the next attempt is
 * planned in any tending (spec 06, Between shells; ADR 0027), is the hive screen's other view:
 * it takes the whole of the frame, the map's place and the panel's (#650). In focus and a breather the hive is on screen, the map where it
 * was: the panel is the tending panel with its controls gone (ADR 0025;
 * #386), the screen's one clock is the session's control's, and the
 * session's line along the map's foot fills. The mix of castes is a small bar
 * under the bee count at all times (`MixStrip`). A breather is a mode of the session's control,
 * not a screen.
 */
export function App({ state, dispatch, now, wall = now, view, selected, saves }: AppProps) {
  const s = state.value;
  // How the player has amounts written, before anything on the screen writes one (#613).
  writeNumbers(s.numbers);
  // The Begin focus sheet's draft while it is open: UI state, never saved.
  const begin = useSignal<BeginDraft | null>(null);
  // The Grimoire's page opened: UI state, never saved.
  const page = useSignal<Concept | null>(null);
  // The sheet the player picked, on every screen, the Opening included; before the paint, so a picked sheet never shows the system's first.
  useLayoutEffect(() => drawSheet(s.sheet, document.documentElement), [s.sheet]);
  // The map's pan and zoom, kept across views and modes: view state, never saved, never a tending action.
  const viewport = useSignal<Viewport>(FIT);
  // The cell a tick on the session's line points to, while it is pointed at, focused or pinned (#400): UI state, never saved.
  const tickCell = useSignal<string | null>(null);
  // The sheet of keys, while it is open (#524): UI state, never saved.
  const keysOpen = useSignal(false);
  // The Settings, while they are open (#543).
  const settingsOpen = useSignal(false);
  // The Hero's sheet, while it is open.
  const heroOpen = useSignal<HeroId | null>(null);
  const onHero = (hero: HeroId) => (heroOpen.value = hero);
  // The Hero just met, until the card on what it does is closed (`Joined.tsx`).
  const joined = useSignal<HeroId | null>(null);
  // The hollow a hive has just begun in, while Hekate's sigil passes over the screen (`Passage.tsx`): UI state, never saved.
  const into = useSignal<string | null>(null);
  /** The hive has swarmed, or the second begun: to its map, by Hekate's sigil where it has gone to another hollow. */
  const onSwarmed = () => {
    const to = state.value.ladder.shell;
    if (to !== s.ladder.shell) into.value = shellById(to).name;
    view.value = 'hive';
  };
  // The Work in hand, picked up from the rail and set down on a cell (#579), the one the rail points at, and the cell a card asked for one for: from a cell's card or by its key, that cell is selected and the rail takes focus. UI state, never saved.
  const held = useSignal<Held | null>(null);
  const forCell = useSignal<string | null>(null);
  const workRead = useSignal<WorkKind | null>(null);
  // The cell whose Work is asked about before it is taken down (#583).
  const downAt = useSignal<string | null>(null);
  const onWork = (cell: string) => {
    selected.value = forCell.value = cell;
    requestAnimationFrame(() => focusWorks());
  };
  // A drag drawing the beeline, while it is drawn: UI state, never saved.
  const tracing = useSignal<Tracing | null>(null);
  // What is pointed at, on the map or in the panel, by the mouse or by keyboard focus (#369): a cell is previewed in the Inspector over the one selected (#302). UI state, never saved.
  const pointing = usePointing();
  // A new map (a swarm, a save imported) has none of the old one's cells: whatever named one is let go before anything reads it, or the Inspector would be handed a cell that isn't there.
  const ground = useRef(s.map.seed);
  if (ground.current !== s.map.seed) {
    ground.current = s.map.seed;
    selected.value = tickCell.value = held.value = downAt.value = null;
    pointing.mouse.value = pointing.keys.value = null;
  }
  // The last cell worth naming that changed hands (ADR 0025): UI state, never saved. The line's ticks are read from the save.
  const happened = useRef<Happenings | null>(null);
  const happenings = (happened.current = happen(happened.current, s, wall()));
  const send = sender(s, dispatch, now);
  // Viewing is never locked by the mode of play: once disclosed, each view opens in tending, focus and a breather alike. Only the hive's decisions wait, each control drawn disabled in its own view.
  const almanac = showsAlmanac(s);
  // The crossroads from the first defeat, where the next attempt is planned (spec 06, Between shells).
  const tree = showsSwarm(s);
  const screen = !almanac || (view.value === 'crossroads' && !tree) ? 'hive' : view.value;
  const onHive = screen === 'hive' || screen === 'crossroads';
  // Whether the crossroads are for the hive that is to fill the second slot (#605), until they are left; its shell is marked as they turn to it, so what they read is what is set. UI state, never saved.
  const second = useSignal(false);
  const forSecond = second.value && screen === 'crossroads' && s.second !== null && s.second.hive === null;
  useLayoutEffect(() => {
    if (!forSecond) second.value = false;
  }, [forSecond, second.value]);
  const onSecond = () => {
    send({ type: 'mark', shell: secondTo(s) });
    second.value = true;
    view.value = 'crossroads';
  };
  // The takeover last closed, by the run it was in: until then the block under the map says the hive has moved (#606). UI state, never saved.
  const movedSeen = useSignal<string | null>(null);
  const { half } = s.session;
  const moved = half === undefined ? null : `${half.shell} ${half.from.played}`;
  // It is in hand only where it can be set down: on the map, in tending.
  const mayHold = screen === 'hive' && waitsFor(s, 'orderWork') === null;
  const inHand = mayHold ? held.value : null;
  const takes = useMemo(() => (inHand === null ? null : cellsFor(s, inHand.kind)), [inHand, s.map, s.groundworks, s.buildings, s.hero]);
  useLayoutEffect(() => {
    if (!mayHold) held.value = null;
  }, [mayHold]);
  useLayoutEffect(() => {
    workRead.value = null;
  }, [screen]);
  /** Picked up: by keyboard or touch focus goes to the map, to set it down on. */
  const hold = (to: Held | null) => {
    held.value = to;
    if (to?.at === null) requestAnimationFrame(toMap);
  };
  /** Asks whether to take down the Work on `cell`; false where there is none to take down now. */
  const askDown = (cell: string): boolean => {
    const may = inHand === null && permits(s, { type: 'takeWorkDown', cell }) === true;
    if (may) downAt.value = cell;
    return may;
  };
  /** A cell of the map pressed: the Work in hand is set down on it where it takes one, and its card opened; else the cell is selected. */
  const press = (cell: string) => {
    movedSeen.value = moved;
    if (inHand === null) return clickCell(cell, selected);
    if (takes?.has(cell) !== true) return;
    send({ type: 'orderWork', cell, kind: inHand.kind });
    held.value = null;
    selected.value = cell;
  };
  const toPage = (to: Concept) => {
    page.value = to;
    view.value = 'grimoire';
  };
  // The totals run on between the hive's steps while it plays (#528): one step is played ahead, once a step.
  const ahead = useMemo(() => stepAhead(s), [s.hive.played, s.honey, s.map, s.levels, s.session.mode]);
  const run = between(s, ahead);
  const ledger = ledgerLines(s, run?.honey);
  // A save restored from its title page is a copy the player has.
  const restore = (text: string) => {
    const result = saves.importText(text);
    if (result === true) noteCopy(state.value.credited);
    return result;
  };
  if (showsOpening(s)) return <Opening fresh={s.credited === 0} dispatch={dispatch} now={now} onIn={() => (into.value = shellById(s.ladder.shell).name)} onRestore={restore} />;
  if (showsCarried(s)) return <Carried state={s} dispatch={dispatch} now={now} />;
  if (showsBeganAgain(s)) return <BegunAgain state={s} dispatch={dispatch} now={now} />;
  const passage = into.value !== null && <Passage to={into.value} onDone={() => (into.value = null)} />;
  if ((storyOwed(s) !== null || (screen === 'crossroads' && hallOwed(s))) && joined.value === null)
    return (
      <>
        <Told state={s} dispatch={dispatch} now={now} onMet={(hero) => (joined.value = hero)} />
        {passage}
      </>
    );
  const next = takesOverNext(s);
  const card = cardShown(s);
  // A new game's screen comes in stages (#668): what isn't there yet keeps its room (`first-hive.css`).
  const stage = stageOf(s);
  // The cell the Inspector reads; with none, its block is where the tutorial's card is shown (#507), and with none of those it reads the Heart (#573).
  const inspected = pointedCell(pointing) ?? selected.value;
  // The cell the Works' card and rail answer for, while it is the one selected.
  const asked = selected.value !== null && forCell.value === selected.value ? selected.value : null;
  // The card reads a Work instead: the one in hand, else the one the rail points at.
  const workShown = inHand?.kind ?? workRead.value;
  return (
    // What has a page of the Grimoire leads to it, once the Grimoire is a screen (`About`).
    <ToPage.Provider value={almanac ? toPage : null}>
    {/* The hive screen never scrolls from 768×600 (frame.css); the Almanac and the Grimoire scroll as pages. */}
    <div class="screen" data-frame={onHive || undefined} data-stage={stage} data-next={screen === 'hive' && card !== null ? card : undefined}>
      <header class="top">
        <h1 class="visually-hidden">Mindhive</h1>
        <div class="standing">
          {/* Fixed slots (The No-Shift Rule): each keeps its width as its number grows. They lead the strip, so the screens, disclosed after the first session, arrive at its end and move neither. */}
          <div class="ledgers">
            <p class="ledger" data-slot="honey">
              <span class="visually-hidden">Honey</span>
              <span class="sep"> · </span>
              <span class="value">
                <span class="figure">{ledger.honey}</span>
                <HoneyMark /> · <span class="rate">{ledger.rate}</span>
              </span>
            </p>
            <p class="ledger" data-slot="bees" data-long={ledger.long || undefined}>
              <span class="visually-hidden">Bees</span>
              <span class="sep"> · </span>
              <span class="value">
                <span class="figure">{ledger.bees}</span>
                <BeeMark />
                {/* The hatching rate, as the honey's rate beside its figure (#407); its place kept while none hatches. */}
                {ledger.hatching !== null && (
                  <>
                    {' · '}
                    <span class="rate">{ledger.hatching}</span>
                  </>
                )}
                {/* The mix of castes, under the count. */}
                <MixStrip state={s} />
              </span>
            </p>
            <Jelly state={s} />
          </div>
          <p class="goal">
            <span class="name">Goal</span>
            <span class="sep"> · </span>
            <span class="value">
              {goal(s)}
              {/* On every view: the other hive will take over, and which it is (#602). */}
              {next !== null && (
                <>
                  {'\u00a0· '}
                  <span class="then">then swap to {within(shellById(next))}</span>
                </>
              )}
            </span>
          </p>
          {almanac && (
            <nav class="views" aria-label="Screens">
              {/* The crossroads are a view of this one, in the map's place (`Watch.tsx`; #504). */}
              <button type="button" aria-pressed={onHive} onClick={() => (view.value = 'hive')}>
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
          {/* On every screen and from the first, always at the strip's end (#543), the quiet dot on it once a copy of the save is worth taking (#629), never in a session. */}
          <button type="button" class="settings-open" aria-label="Settings" aria-haspopup="dialog" data-unseen={(s.session.mode === 'tending' && copyDue(s.credited)) || undefined} onClick={() => (settingsOpen.value = true)}>
            <Gear />
          </button>
        </div>
        <SessionBar state={s} dispatch={dispatch} now={now} begin={begin} />
      </header>
      {screen === 'grimoire' ? (
        <Grimoire state={s} page={page} dispatch={dispatch} now={now} />
      ) : screen === 'almanac' ? (
        <main class="almanac" aria-label="Almanac">
          <h2 class="visually-hidden">Almanac</h2>
          <AlmanacView state={s} dispatch={dispatch} now={now} localDay={localDayKey} />
        </main>
      ) : (
        // The hive screen's frame (#301, #368): the map at the left with the Inspector's block in the band under it, the column its fixed width at the right.
        <div class="frame" data-view={screen}>
          <main class="hive">
            <Watch state={s} view={view} tree={tree} dispatch={dispatch} now={now} pointing={pointing} second={second} onSecond={onSecond} />
            {screen === 'crossroads' ? (
              <CrossroadsPage state={s} dispatch={dispatch} now={now} onHero={onHero} onSwarmed={onSwarmed} second={forSecond} onSecond={onSecond} onFirst={() => (second.value = false)} />
            ) : (
              <>
            {/* In tending a drag draws the beeline from the hive's ground across the shell's (spec 04, The beeline); a drag elsewhere pans. */}
            <ShellMap
              state={s}
              selected={selected}
              wall={wall}
              viewport={viewport}
              pointing={pointing}
              tickCell={tickCell}
              onKeys={() => (keysOpen.value = true)}
              onCell={press}
              onMenu={askDown}
              rail={<WorksRail state={s} dispatch={dispatch} now={now} read={workRead} forCell={asked} held={inHand} onHold={hold} onOrdered={() => (forCell.value = workRead.value = null)} />}
              placing={inHand === null || takes === null ? null : { kind: inHand.kind, cells: takes }}
              tracing={tracing.value}
              trace={{
                starts: (key) => inHand === null && stage !== 'first' && tracesFrom(s, key),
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
              </>
            )}
          </main>
          {/* The map's foot (#368): a band under the map, which the map's box stops short of, so no cell is ever under the Inspector. */}
          {screen === 'hive' && (
          <div class="map-foot" data-blank={(stage === 'first' && selected.value === null) || undefined}>
            {workShown !== null ? (
              <WorkCard state={s} kind={workShown} held={inHand !== null} onPutBack={() => (held.value = null)} over={pointedCell(pointing)} forCell={asked} />
            ) : moved !== null && movedSeen.value !== moved ? (
              <Moved state={s} onClose={() => (movedSeen.value = moved)} />
            ) : (
              <>
                {/* With a card in the panel's column the block is the Inspector's as ever; the first screen has it only for a cell selected. */}
                {(inspected !== null || card === null || standsBeside(card, stage)) && <Inspector state={s} cell={stage === 'first' ? selected.value : inspected} run={run} onWork={onWork} dispatch={dispatch} now={now} />}
                {inspected === null && card !== null && stage !== 'first' && <Card state={s} card={card} />}
              </>
            )}
            {/* A deposit, a demon or a heart taken or lost names itself here for a few seconds, over the Inspector. */}
            <Named state={s} named={happenings.named} onCrossroads={() => (view.value = 'crossroads')} />
          </div>
          )}
          {stage !== 'first' && <HiveKeys state={s} dispatch={dispatch} now={now} viewport={viewport} inspected={screen === 'hive' ? inspected : null} onWork={onWork} onDown={askDown} view={view} />}
          <HeroSheet state={s} open={heroOpen} dispatch={dispatch} now={now} />
          {/* Not at the crossroads, where the page may be about the other hive (#650). */}
          {screen === 'hive' && <Column state={s} honey={run?.honey} dispatch={dispatch} now={now} pointing={pointing} selected={selected} card={card} onHero={onHero} />}
          {downAt.value !== null && (
            <TakeDown
              state={s}
              cell={downAt.value}
              onKeep={() => (downAt.value = null)}
              onTake={() => {
                send({ type: 'takeWorkDown', cell: downAt.value! });
                downAt.value = null;
              }}
            />
          )}
          {inHand !== null && <HeldWork held={inHand} refused={pointing.mouse.value !== null && 'cell' in pointing.mouse.value && takes?.has(pointing.mouse.value.cell) !== true} onPutBack={() => (held.value = null)} />}
        </div>
      )}
      <ScreenKeys state={s} dispatch={dispatch} now={now} view={view} screen={screen} tree={tree} almanac={almanac} second={second} onSecond={onSecond} open={keysOpen} settings={settingsOpen} />
      {/* The honesty and return reports, while owed: one modal over the whole screen on every view (#324). */}
      <Reports state={s} dispatch={dispatch} now={now} />
      {/* The sheet that begins a session, while it is open: a modal over the whole screen on every view (#387). */}
      <BeginFocusDialog state={s} draft={begin} dispatch={dispatch} now={now} />
      <Joined state={s} open={joined} />
      {passage}
      <Settings state={s} open={settingsOpen} dispatch={dispatch} now={now} saves={saves} />
    </div>
    </ToPage.Provider>
  );
}
