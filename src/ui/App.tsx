import type { ReadonlySignal, Signal } from '@preact/signals';
import { showsFinale, showsOpening, absorbedShare, fogReadout, availableVarieties, canSwarm, canTarget, CATALOGUE, disclosure, foundedHive, fillsStone, goalHint, grimoireEntries, hiveRates, isDecan, isFree, isPath, isSign, isPlanet, keyOf, motesOf, pointsLit, remaining, stoneStage, remainingSigils, PLANET_SYMBOL, reattunementOpen, type Action, type Concept, type GameState, type Hex, type Hive, type PathName, type Planet, type SigilKind, type Variety } from '../engine/engine';
import { HiveMap } from './HiveMap';
import { navigationRef, type NavigationOptions } from './mapNavigation';
import { fitInspectorRef } from './inspectorFit';
import { ZoomCluster } from './ZoomCluster';
import { MAP_FRAME } from './mapGeometry';
import { viewBox, type Viewport } from './viewport';
import { Inspector, inspectedCell, type Inspected } from './Inspector';
import { PlanetRow } from './PlanetRow';
import { PathsStrip } from './PathsStrip';
import { ArcBlock } from './ArcBlock';
import { highlightedPaths } from './highlight';
import { HeldGlyph, type HeldMark, type Pointer } from './HeldGlyph';
import { honeyChange, offHive, placementPreview, placing } from './preview';
import { ZodiacTab } from './ZodiacTab';
import { QueenRow } from './QueenRow';
import { StoneBar } from './Stone';
import type { BeginDraft } from './BeginFocusDialog';
import { SessionBar } from './SessionBar';
import { Ledger } from './Ledger';
import { StandingSettings } from './StandingSettings';
import { SwarmDialog } from './SwarmDialog';
import { Finale } from './Finale';
import { Opening } from './Opening';
import { Reattunement } from './Reattunement';
import { ReportBanner } from './TendingPanel';
import { Grimoire } from './Grimoire';
import { SaveControls, type SaveControlsProps } from './SaveControls';
import { Settings } from './Settings';
import { AlmanacView } from './Almanac';
import { localDayKey } from './host';
import type { LocalDay } from '../engine/engine';

export type { BeginDraft };

export interface AppProps {
  state: ReadonlySignal<GameState>;
  dispatch: (action: Action) => void;
  /** Wall-clock ms, used only to stamp the actions the player sends. */
  now: () => number;
  /** What the player has picked up to place: UI state, never saved. */
  picked: Signal<Picked | null>;
  /** What the player is dragging, from press to release: UI state, never saved. */
  drag: Signal<Picked | null>;
  /** The cell, sign, decan, Queen item, path or planet shown in the Inspector, set by any click on one: UI state, never saved. */
  inspected: Signal<Inspected | null>;
  /** The Begin focus dialog's choices while it is open, else null: UI state, never saved. */
  begin: Signal<BeginDraft | null>;
  /**
   * The view on screen: the hive, or the Almanac or Grimoire once disclosed.
   * UI state, never saved. Optional so a hive-only render needs no view.
   */
  view?: Signal<View>;
  /** The Grimoire entry opened: UI state, never saved. Optional, like `view`. */
  entry?: Signal<Concept | null>;
  /** Whether the swarm confirmation is open: UI state, never saved. Optional, like `view`. */
  swarming?: Signal<boolean>;
  /** Whether the player asks for reduced motion: the qi then holds still. UI state, never saved. Optional, like `view`. */
  still?: ReadonlySignal<boolean>;
  /** The map's pan and zoom: UI state, never saved. Optional, like `view`; without it the map is fitted and fixed. */
  viewport?: Signal<Viewport>;
  /** Export and import of the save, shown in the Almanac. */
  saves?: SaveControlsProps;
  /** The local day of a wall-clock time, for the Almanac. Defaults to the browser's calendar day. */
  localDay?: LocalDay;
  /** Where a mouse or pen pointer is, which a held glyph follows: UI state, never saved. Optional, like `view`; touch never sets it, and a touch clears it. */
  pointer?: Signal<Pointer | null>;
  /** The cell a mouse or pen pointer is over, which a held glyph previews, cleared as the pointer leaves it: UI state, never saved. Optional, like `view`. */
  hovered?: Signal<Hex | null>;
  /** The path whose letter in the paths strip a mouse or pen is over, highlighting it (spec 13): UI state, never saved. Optional, like `view`. */
  hoveredPath?: Signal<PathName | null>;
  /**
   * The sign, decan or Queen item hovered or focused, previewed in the Inspector
   * only while nothing is clicked (spec 15): UI state, never saved. Optional, like
   * `view`; without it a hover previews nothing.
   */
  glance?: Signal<Inspected | null>;
}

export type { Pointer } from './HeldGlyph';

export type { Inspected } from './Inspector';

/** The views the screen can show. */
export type View = 'hive' | 'almanac' | 'grimoire';

/** The Heart's cell, which the docked Inspector reads with nothing selected. */
const HEART: Hex = { q: 0, r: 0 };

/** A glyph picked up from the allowance, a sigil from its allowance, or whatever is on a cell of the hive. */
export type Picked =
  | { readonly from: 'allowance'; readonly variety: Variety }
  | { readonly from: 'sigils'; readonly sigil: SigilKind }
  | { readonly from: 'cell'; readonly cell: Hex };

/** The last hive `bivouacHive` gave, with what it was founded from. */
let lastFounded: { readonly from: Pick<GameState, 'hive' | 'queen' | 'unsealed'>; readonly hive: Hive } | null = null;

/**
 * The hive the bivouac's map draws, `foundedHive`, kept while what it depends
 * on is unchanged so each render draws the very same hive and what is derived
 * from it (`pathCells`) stays cached. In the bivouac the hive laid out (`hive`)
 * stands for the seed, swarm count and jelly paid it was generated from; the
 * Queen row and the unsealed planets furnish it.
 */
function bivouacHive(s: GameState): Hive {
  const from = lastFounded?.from;
  if (lastFounded && from?.hive === s.hive && from.queen === s.queen && from.unsealed === s.unsealed) return lastFounded.hive;
  lastFounded = { from: { hive: s.hive, queen: s.queen, unsealed: s.unsealed }, hive: foundedHive(s) };
  return lastFounded.hive;
}

/**
 * Esc clears a clicked selection (spec 15): the Inspector reads the Heart
 * again, and a hover previews again. While a dialog or sheet is open on
 * `doc`, its Esc is that dialog's to close, and the selection stays.
 */
export function clearSelectionByKey(key: string, inspected: Signal<Inspected | null>, doc: Pick<ParentNode, 'querySelector'>): void {
  if (key !== 'Escape' || doc.querySelector('[role="dialog"], [role="alertdialog"]')) return;
  inspected.value = null;
}

export function App({ state, dispatch, now, picked, drag, inspected, begin, view, entry, swarming, still, viewport, saves, localDay = localDayKey, pointer, hovered, hoveredPath, glance }: AppProps) {
  const s = state.value;
  // A new game (#85): the Opening, once, before the first screen.
  if (showsOpening(s)) return <Opening dispatch={dispatch} now={now} />;
  // The first Stone made (#53): the finale takes the whole screen until left.
  if (showsFinale(s)) return <Finale dispatch={dispatch} now={now} />;
  // What the game has disclosed so far (03-cadence.md, the first screen).
  const shows = new Set(disclosure(s));
  // The bivouac (spec 13): between a swarm and the founding, the next hive drawn faintly as founding would deploy it.
  const bivouac = s.bivouac;
  const drawn: GameState = bivouac ? { ...s, hive: bivouacHive(s) } : s;
  // Placement is locked outside tending, and in the bivouac: nothing is picked, nothing dispatched.
  const tending = s.session.mode === 'tending' && !bivouac;
  const held = tending ? picked.value : null;
  // A glyph being dragged is shown as picked up, with the cells it can go to.
  const shown = tending ? (drag.value ?? held) : null;

  /** Whether `glyph` can go to `cell`: a free cell, or another glyph or sigil to swap with when it comes from the hive. */
  const canGo = (glyph: Picked, cell: Hex) =>
    isFree(s.hive, cell) || (glyph.from === 'cell' && keyOf(glyph.cell) !== keyOf(cell) && !!s.hive.contents[keyOf(cell)]);

  /** How many more of `sigil` the hive's sigil allowance lets the player place. */

  /**
   * Sends `place` for a glyph from the allowance, `placeSigil` for a sigil from
   * its allowance, `move` for what is on a cell to a free cell, or `swap` for it
   * dropped on another occupied cell, stamped with the time.
   */
  const placeOrMove = (glyph: Picked, cell: Hex) => dispatch(placing(s, glyph, cell, now()));

  /** Targets `cell` (spec 15): as the Inspector's Target, tending only and never with a report owed, and not the target already. */
  const onTarget = (cell: Hex) => {
    if (bivouac || !canTarget(s, cell) || (s.hive.target && keyOf(s.hive.target) === keyOf(cell))) return;
    dispatch({ type: 'target', cell, at: now() });
  };

  /** A double-click on `cell`: it targets a qliphah (spec 15) and, in tending, picks up a glyph or sigil (spec 16). */
  const onDouble = (cell: Hex) => {
    onTarget(cell);
    if (tending && s.hive.contents[keyOf(cell)]) picked.value = { from: 'cell', cell };
  };

  const onCell = (cell: Hex, touch = false) => {
    // On touch a second tap on the selected cell is a double-click: it targets a qliphah (spec 15) and picks up a glyph (spec 16).
    const was = inspected.value === null ? null : inspectedCell(inspected.value);
    const again = touch && was !== null && keyOf(was) === keyOf(cell);
    // Any click on a cell inspects it, in every mode; picking and placing follow.
    inspected.value = cell;
    if (again) onTarget(cell);
    if (!tending) return;
    // A glyph or a sigil: either is picked up, moved and swapped alike.
    const glyph = s.hive.contents[keyOf(cell)];
    if (glyph && held?.from === 'cell' && canGo(held, cell)) {
      // A glyph picked up from the hive, clicked onto another glyph: they swap.
      placeOrMove(held, cell);
      picked.value = null;
      return;
    }
    if (glyph) {
      // A click inspects a glyph and nothing else (spec 16): it puts down the glyph it holds, and a second tap picks it up, as a double-click does.
      const same = held?.from === 'cell' && keyOf(held.cell) === keyOf(cell);
      if (same) picked.value = null;
      else if (again) picked.value = { from: 'cell', cell };
      return;
    }
    if (held && canGo(held, cell)) {
      placeOrMove(held, cell);
    }
    picked.value = null;
  };

  const onPick = (variety: Variety) => {
    if (!tending) return;
    if (held?.from === 'cell') {
      // A glyph picked up from the hive goes back to the allowance.
      dispatch({ type: 'remove', cell: held.cell, at: now() });
      picked.value = null;
    } else if ((held?.from === 'allowance' && held.variety === variety) || remaining(s, CATALOGUE[variety].planet) <= 0) {
      picked.value = null;
    } else {
      picked.value = { from: 'allowance', variety };
    }
  };

  /** Picks a sigil from its allowance, as `onPick` does a glyph. */
  const onPickSigil = (sigil: SigilKind) => {
    if (!tending) return;
    if (held?.from === 'cell') {
      dispatch({ type: 'remove', cell: held.cell, at: now() });
      picked.value = null;
    } else if ((held?.from === 'sigils' && held.sigil === sigil) || remainingSigils(s, sigil) <= 0) {
      picked.value = null;
    } else {
      picked.value = { from: 'sigils', sigil };
    }
  };

  /**
   * Any click on a planet of the row shows it in the Inspector. In tending it
   * takes back a glyph picked up from the hive, or picks up the planet's one
   * variety; a planet with several expands to them (it is the one inspected),
   * and a second click folds it again.
   */
  const onPlanet = (planet: Planet) => {
    const varieties = availableVarieties(s, planet);
    const folds = tending && held?.from !== 'cell' && varieties[1] !== undefined && inspected.value === planet;
    inspected.value = folds ? null : planet;
    if (!tending) return;
    if (held?.from === 'cell') {
      dispatch({ type: 'remove', cell: held.cell, at: now() });
      picked.value = null;
    } else if (varieties.length === 1) {
      onPick(varieties[0]!);
    }
  };

  /** Pressing on a glyph or sigil starts a drag of it, during tending. */
  const onDragStart = (source: Picked) => {
    if (!tending) return;
    if (source.from === 'allowance' && remaining(s, CATALOGUE[source.variety].planet) <= 0) return;
    if (source.from === 'sigils' && remainingSigils(s, source.sigil) <= 0) return;
    drag.value = source;
  };

  /** Releasing a drag over `cell` places or moves the glyph there, if the cell is free. */
  const onDrop = (cell: Hex) => {
    const source = tending ? drag.value : null;
    if (!source || !canGo(source, cell)) return;
    placeOrMove(source, cell);
    picked.value = null;
    inspected.value = cell;
  };

  /** Releasing a drag from the hive over the planet row takes the glyph off, back into the allowance. */
  const onReturn = () => {
    const source = tending ? drag.value : null;
    if (source?.from !== 'cell') return;
    dispatch({ type: 'remove', cell: source.cell, at: now() });
    picked.value = null;
  };

  const focus = s.session.mode === 'focus';
  // Pan and zoom, in every mode; a second finger drops a glyph drag under way.
  const navigation: NavigationOptions = { ...(still && { still }), cancelDrag: () => (drag.value = null) };
  // Any release ends the drag; a release over a cell has already been handled.
  const endDrag = () => (drag.value = null);
  // The rates of the mode producing now; tending shows what focus would make.
  const selected = inspected.value;
  // A hover or focus previews in the Inspector only while nothing is clicked (spec 15); leaving it ends the preview.
  const glimpse = (item: Inspected | null) => glance && (glance.value = item);
  const glanced = selected === null ? (glance?.value ?? null) : null;
  const selectedCell = selected === null ? null : inspectedCell(selected);
  const producing = s.session.mode === 'breather' ? 'breather' : 'focus';
  const rates = hiveRates(s, producing);
  // The held glyph over a cell it can go to previews the placement (spec 12): its paths and its honey change.
  const over = shown && hovered?.value;
  // Over such a cell the held hex snaps into it (spec 13); elsewhere it floats at the pointer.
  const snap = shown && over && canGo(shown, over) ? over : null;
  const preview = shown && snap ? placementPreview(s, shown, snap, producing) : null;
  // The paths highlighted (spec 13): those through the hovered or inspected cell, and a letter hovered or inspected.
  // While a held glyph's preview shows, it replaces every cell's highlight, hovered and inspected: the paths it would be on.
  const highlighted = highlightedPaths(s.hive, rates.paths, {
    cells: preview ? [] : [hovered?.value ?? null, selectedCell],
    paths: [hoveredPath?.value ?? null, isPath(selected) ? selected : null],
  });
  const previewed = preview ? [...preview.lit, ...preview.strengthened, ...preview.through].map((p) => p.path) : [];
  // The swarm confirmation, only while a swarm is possible; outside it Swarm and Auto-swarm are drawn disabled.
  const swarmable = shows.has('swarm') && canSwarm(s);
  const acting = tending && s.honesty === null;
  // Every mode but tending and the bivouac: focus or a breather.
  const producingNow = s.session.mode !== 'tending';
  // The Almanac and the Grimoire open in place of the map and the column, once disclosed.
  const onView = view?.value ?? 'hive';
  // The view drawn: the one chosen once disclosed, else the hive.
  const screen: View = shows.has(onView) ? onView : 'hive';
  // The Grimoire entry the Goal points to (spec 12), once the Grimoire can be visited and shows it.
  const hint = goalHint(s);
  const hinted = view && shows.has('grimoire') && hint && grimoireEntries(s).some((e) => e.concept === hint) ? hint : null;
  const openHint = hinted
    ? () => {
        if (view) view.value = 'grimoire';
        if (entry) entry.value = hinted;
        dispatch({ type: 'markSeen', concept: hinted, at: now() });
      }
    : undefined;
  return (
    <div
      class="screen"
      onPointerMove={(e) => {
        // A held glyph follows a mouse or pen; on touch it stays where it is, since there is no hover.
        if (pointer && e.pointerType !== 'touch') pointer.value = { x: e.clientX, y: e.clientY };
      }}
      onPointerDown={(e) => {
        // A touch on a device with a mouse too forgets where the mouse was, so a glyph it picks up stays put.
        if (e.pointerType !== 'touch') return;
        if (pointer) pointer.value = null;
        if (hovered) hovered.value = null;
      }}
    >
      {/* A save made under the old habit rules (spec 14): its one-time Re-attunement, over the game until it complies. */}
      {reattunementOpen(s) && <Reattunement state={s} dispatch={dispatch} now={now} />}
      <SessionBar
        state={s}
        dispatch={dispatch}
        now={now}
        begin={begin}
        view={view}
        beginFocus={shows.has('beginFocus')}
        views={{ almanac: shows.has('almanac'), grimoire: shows.has('grimoire') }}
      />
      <Ledger
        state={s}
        spirit={rates.spirit}
        shows={{ spirit: shows.has('spirit'), jelly: shows.has('jelly'), goal: shows.has('goal'), target: shows.has('target'), swarm: shows.has('swarm') }}
        acting={acting}
        onSwarm={() => swarming && (swarming.value = true)}
        onHoney={() => (inspected.value = HEART)}
        onJelly={() => (inspected.value = 'queen')}
        onGoalHint={openHint}
      >
        {swarmable && swarming?.value && <SwarmDialog state={s} open={swarming} dispatch={dispatch} now={now} />}
      </Ledger>
      {/* The planet bar (spec 14, Letters by the map): the arc block, then the planet row, one line in every mode; it scrolls sideways only on phones. */}
      <div class="planet-bar">
        <ArcBlock state={s} />
        <PlanetRow
          state={drawn}
          tending={tending}
          picked={shown && offHive(shown)}
          expanded={tending && isPlanet(selected) ? selected : null}
          onPlanet={onPlanet}
          onPick={onPick}
          onDragStart={(variety) => onDragStart({ from: 'allowance', variety })}
          onPickSigil={onPickSigil}
          onDragSigil={(sigil) => onDragStart({ from: 'sigils', sigil })}
          returning={shown?.from === 'cell'}
          onReturn={onReturn}
        />
      </div>
      {screen === 'almanac' && (
        // A planning view with no effect on the hive; export and import live here, off the first screen.
        <section class="almanac" aria-label="Almanac">
          {/* Named for a screen reader; the bar's view button already names it on screen. */}
          <h2 class="visually-hidden">Almanac</h2>
          <AlmanacView state={s} dispatch={dispatch} now={now} localDay={localDay} />
          {saves && <SaveControls {...saves} />}
          <Settings state={s} dispatch={dispatch} now={now} />
        </section>
      )}
      {screen === 'grimoire' && <Grimoire state={s} entry={entry} dispatch={dispatch} now={now} />}
      {screen === 'hive' && (
        <main class="hive" onPointerUp={endDrag} onPointerCancel={endDrag}>
          <div class={bivouac ? 'map bivouac' : 'map'} {...(viewport && { ref: navigationRef(viewport, navigation) })}>
            <HiveMap
              hive={drawn.hive}
              fogReadout={fogReadout(drawn)?.join(' ') ?? null}
              onFog={() => (inspected.value = 'fog')}
              targetShare={s.hive.target ? absorbedShare(s, s.hive.target) : 0}
              absorbed={s.absorbed}
              motes={motesOf(s, rates)}
              supernalsLit={pointsLit(s)}
              stoneStages={fillsStone(s) ? stoneStage(s).index : null}
              picked={shown?.from === 'cell' ? shown.cell : null}
              inspected={selectedCell}
              available={(c) => shown !== null && canGo(shown, c)}
              onCell={onCell}
              onTarget={onDouble}
              onDragStart={(cell) => onDragStart({ from: 'cell', cell })}
              onDrop={onDrop}
              routes={producingNow ? rates.routes : []}
              paths={rates.paths}
              highlighted={highlighted}
              preview={preview}
              ghost={shown && snap && pointer?.value ? { cell: snap, mark: heldMark(s, shown) } : null}
              onHover={(cell) => hovered && (hovered.value = cell)}
              onPath={(path) => (inspected.value = path)}
              // A paused session moves nothing on the map: its qi holds still as under reduced motion (#93).
              still={(still?.value ?? false) || (focus && s.session.paused)}
              {...(viewport && { viewBox: viewBox(viewport.value, MAP_FRAME) })}
            />
            {/* The path letters by the map (spec 14): a column down its left edge, a row across its top on phones. */}
            <PathsStrip
              state={s}
              rates={rates}
              preview={preview}
              highlighted={new Set([...highlighted, ...previewed])}
              onPath={(path) => (inspected.value = path)}
              onHover={(path) => hoveredPath && (hoveredPath.value = path)}
            />
            {/*
              The toolbar along the map's lower edge (spec 16): the standing settings, each as disclosed and
              drawn disabled outside tending, beside the zoom cluster. The bivouac sets none of them.
            */}
            <div class="map-toolbar" aria-label="Map toolbar">
              {!bivouac && (
                <StandingSettings
                  state={s}
                  shows={{ tithe: shows.has('target'), autoBuy: shows.has('autoBuy'), autoSwarm: shows.has('autoSwarm') }}
                  acting={acting}
                  onTithe={(tithe) => dispatch({ type: 'setTithe', tithe, at: now() })}
                  onAutoBuy={(on) => dispatch({ type: 'setAutoBuy', on, at: now() })}
                  onAutoSwarm={() => (inspected.value = 'autoSwarm')}
                />
              )}
              {viewport && <ZoomCluster viewport={viewport} options={navigation} />}
            </div>
            {/* The last result, over the top of the map until dismissed (spec 13). */}
            <ReportBanner state={s} onDismiss={() => dispatch({ type: 'dismiss', at: now() })} />
          </div>
          {/* The Inspector takes the height the panel leaves, cut to whole lines (spec 16). */}
          <div class="side" ref={fitInspectorRef}>
            {/* The calm line, on top in a breather (spec 13): nothing to do but step away; the way back is in the bar. */}
            {!focus && s.breather && <p class="calm">Step away. The hive is working.</p>}
            {/* Docked: with nothing selected it reads the Heart. */}
            <Inspector state={s} rates={rates} inspected={selected ?? glanced ?? HEART} idle={(selected ?? glanced) === null} dispatch={dispatch} now={now} onPath={(path) => (inspected.value = path)} />
            {bivouac ? (
              // The bivouac's column (spec 13): the Queen row, spent here and nowhere else.
              <section class="panel bivouac-panel" aria-label="Bivouac">
                <QueenRow state={s} dispatch={dispatch} now={now} onSelect={(item) => (inspected.value = item)} onPreview={glimpse} />
              </section>
            ) : (
              /*
                One panel in every mode (spec 11): focus and a breather show what
                tending shows, every control that spends, places or targets disabled.
              */
              <section class={`panel ${focus ? 'focus-panel' : s.breather ? 'breather' : 'tending-panel'}`} aria-label={focus ? 'Focus' : s.breather ? 'Breather' : 'Tending'}>
                {/* What a session fills of the Stone, once disclosed (#52). */}
                {producingNow && shows.has('stone') && <StoneBar state={s} />}
                {/* The Zodiac table, the column's one panel now the Queen row is spent in the bivouac (spec 13). */}
                <ZodiacTab
                  state={s}
                  dispatch={dispatch}
                  now={now}
                  onSelect={(sign) => (inspected.value = sign)}
                  onSelectDecan={(decan) => (inspected.value = decan)}
                  onPreview={glimpse}
                  decans={shows.has('decans')}
                  selected={selected !== null && (isSign(selected) || isDecan(selected)) ? selected : null}
                />
              </section>
            )}
          </div>
        </main>
      )}
      {shown && pointer && <HeldGlyph pointer={pointer} mark={heldMark(s, shown)} snapped={snap !== null} change={preview && honeyChange(preview)} />}
    </div>
  );
}

/** What a held hex shows: its planet's symbol and variety, or a sigil's mark and name. */
function heldMark(s: GameState, held: Picked): HeldMark {
  if (held.from === 'allowance') return { symbol: PLANET_SYMBOL[CATALOGUE[held.variety].planet], name: held.variety };
  if (held.from === 'sigils') return { symbol: '◇', name: held.sigil };
  const content = s.hive.contents[keyOf(held.cell)];
  if (content?.kind === 'glyph') return { symbol: PLANET_SYMBOL[content.planet], name: content.variety };
  return { symbol: '◇', name: content?.kind === 'sigil' ? content.sigil : '' };
}
