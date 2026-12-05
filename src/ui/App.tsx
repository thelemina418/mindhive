import { batch, type Signal } from '@preact/signals';
import { showsFinale, showsOpening, absorbedShare, cellsWithin, HIVE_RADIUS, isFree, fogReadout, disclosure, fillsStone, goalHint, grimoireEntries, hiveRates, isDecan, isElementLevel, isPath, isSign, isPlanet, motesOf, permits, pointsLit, stoneStage, reattunementOpen, honeyPerSecond, type GameState, type Hex } from '../engine/engine';
import { HiveMap } from './HiveMap';
import { navigationRef, type NavigationOptions } from './mapNavigation';
import { fitInspectorRef } from './inspectorFit';
import { ZoomCluster } from './ZoomCluster';
import { MAP_FRAME } from './mapGeometry';
import { viewBox } from './viewport';
import { Inspector, inspectedCell, type Inspected } from './Inspector';
import { PlanetRow } from './PlanetRow';
import { PathsStrip } from './PathsStrip';
import { ArcBlock } from './ArcBlock';
import { actsOn, highlightedPaths } from './highlight';
import { HeldGlyph } from './HeldGlyph';
import { NextFrame } from './NextFrame';
import { cellGainsWithin, honeyChange, offHive, placementPreview } from './preview';
import { canGo, gesture, shownOf, type Gesture, type Step } from './hold';
import { ZodiacTab } from './ZodiacTab';
import { QueenRow } from './QueenRow';
import { VowRow } from './VowRow';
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
import { SaveControls } from './SaveControls';
import { Settings } from './Settings';
import { AlmanacView } from './Almanac';
import { localDayKey } from './host';
import { bivouacHive, heldMark } from './appHive';
import type { AppProps, Picked, View } from './appProps';

export type { AppProps, BeginDraft, Picked, View };
export type { Pointer } from './HeldGlyph';
export type { Inspected } from './Inspector';

/** How long a held glyph's per-cell preview routes in one frame (#204), in ms: half a 60 Hz frame. */
const GAINS_BUDGET_MS = 8;

/** The Heart's cell, which the docked Inspector reads with nothing selected. */
const HEART: Hex = { q: 0, r: 0 };

/**
 * Esc clears a clicked selection (spec 15): the Inspector reads the Heart
 * again, and a hover previews again. While a dialog or sheet is open on
 * `doc`, its Esc is that dialog's to close, and the selection stays.
 */
export function clearSelectionByKey(key: string, inspected: Signal<Inspected | null>, doc: Pick<ParentNode, 'querySelector'>): void {
  if (key !== 'Escape' || doc.querySelector('[role="dialog"], [role="alertdialog"]')) return;
  inspected.value = null;
}

export function App({ state, dispatch, now, picked, drag, inspected, begin, view, entry, swarming, still, viewport, saves, localDay = localDayKey, pointer, hovered, hoveredPath, hoveredReadout, glance, gainsTick }: AppProps) {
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
  // The held-glyph gesture (src/ui/hold.ts): each press, release, drop and return sets the signals and dispatches what it sends.
  const act = (transition: (g: Gesture) => Step) => {
    const next = transition(gesture(s, { picked: picked.value, drag: drag.value, inspected: inspected.value }, now()));
    batch(() => {
      picked.value = next.picked;
      drag.value = next.drag;
      inspected.value = next.inspected;
    });
    next.actions.forEach(dispatch);
  };
  // A glyph being dragged is shown as picked up, with the cells it can go to; while placing waits, nothing is.
  const shown = shownOf(s, { picked: picked.value, drag: drag.value });

  const focus = s.session.mode === 'focus';
  // Pan and zoom, in every mode; a second finger drops a glyph drag under way.
  const navigation: NavigationOptions = { ...(still && { still }), cancelDrag: () => act((g) => g.release()) };
  // Any release ends the drag; a release over a cell has already been handled.
  const endDrag = () => act((g) => g.release());
  // The rates of the mode producing now; tending shows what focus would make.
  const selected = inspected.value;
  // A hover or focus previews in the Inspector only while nothing is clicked (spec 15); leaving it ends the preview.
  const glimpse = (item: Inspected | null) => glance && (glance.value = item);
  const glanced = selected === null ? (glance?.value ?? null) : null;
  const selectedCell = selected === null ? null : inspectedCell(selected);
  const producing = s.session.mode === 'breather' ? 'breather' : 'focus';
  // Read from the hive drawn (#158): in the bivouac, the one founding would deploy, as the map and the Inspector read it.
  const rates = hiveRates(drawn, producing);
  // The held glyph over a cell it can go to previews the placement (spec 12): its paths and its honey change.
  const over = shown && hovered?.value;
  // Over such a cell the held hex snaps into it (spec 13); elsewhere it floats at the pointer.
  const snap = shown && over && canGo(s, shown, over) ? over : null;
  const preview = shown && snap ? placementPreview(s, shown, snap, producing) : null;
  // Every free cell it may go to shows the honey/s placing it there would add in a focus session (#204):
  // given a tick, routed a frame's budget at a time, the next pass on the next frame; else all at once.
  const free = shown && !bivouac ? cellsWithin(HIVE_RADIUS).filter((c) => isFree(s.hive, c) && canGo(s, shown, c)) : null;
  const pass = shown && free ? cellGainsWithin(s, shown, free, gainsTick ? GAINS_BUDGET_MS : Infinity) : null;
  const gains = pass?.gains ?? null;
  // The paths highlighted (spec 13): those through the hovered or inspected cell, and a letter hovered or inspected.
  // While a held glyph's preview shows, it replaces every cell's highlight, hovered and inspected: the paths it would be on.
  const highlighted = highlightedPaths(drawn.hive, rates.paths, {
    cells: preview ? [] : [hovered?.value ?? null, selectedCell],
    paths: [hoveredPath?.value ?? null, isPath(selected) ? selected : null],
  });
  // A Dignity readout hovered (spec 18): its glyphs and the routes through them, the rest dimmed.
  const acting = hoveredReadout?.value ? actsOn(drawn.hive, rates.routes, hoveredReadout.value) : null;
  const previewed = preview ? [...preview.lit, ...preview.strengthened, ...preview.through].map((p) => p.path) : [];
  // The swarm confirmation, only while a swarm is possible; outside it Swarm and Auto-swarm are drawn disabled.
  const swarmable = shows.has('swarm') && permits(s, { type: 'swarm' }) === true;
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
        honeyRate={{ perSecond: honeyPerSecond(rates, producing), mode: producing }}
        shows={{ spirit: shows.has('spirit'), jelly: shows.has('jelly'), goal: shows.has('goal'), target: shows.has('target'), swarm: shows.has('swarm') }}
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
          picked={shown && offHive(shown)}
          expanded={isPlanet(selected) ? selected : null}
          onPlanet={(planet) => act((g) => g.planet(planet))}
          onPick={(variety) => act((g) => g.pick(variety))}
          onDragStart={(variety) => act((g) => g.press({ from: 'allowance', variety }))}
          onPickSigil={(sigil) => act((g) => g.pickSigil(sigil))}
          onDragSigil={(sigil) => act((g) => g.press({ from: 'sigils', sigil }))}
          returning={shown?.from === 'cell'}
          onReturn={() => act((g) => g.returned())}
          onDignity={(planet) => hoveredReadout && (hoveredReadout.value = planet && { kind: 'dignity', planet })}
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
              motes={motesOf(drawn, rates)}
              supernalsLit={pointsLit(s)}
              stoneStages={fillsStone(s) ? stoneStage(s).index : null}
              picked={shown?.from === 'cell' ? shown.cell : null}
              inspected={selectedCell}
              available={(c) => shown !== null && canGo(s, shown, c)}
              onCell={(cell, touch) => act((g) => g.cell(cell, touch))}
              onTarget={(cell) => act((g) => g.double(cell))}
              onDragStart={(cell) => act((g) => g.press({ from: 'cell', cell }))}
              onDrop={(cell) => act((g) => g.drop(cell))}
              routes={producingNow ? rates.routes : []}
              byCell={rates.byCell}
              paths={rates.paths}
              highlighted={highlighted}
              actsOn={acting}
              preview={preview}
              ghost={shown && snap && pointer?.value ? { cell: snap, mark: heldMark(s, shown) } : null}
              gains={gains}
              onHover={(cell) => hovered && (hovered.value = cell)}
              onPath={(path) => (inspected.value = path)}
              // A paused session moves nothing on the map: its qi holds still as under reduced motion (#93).
              still={(still?.value ?? false) || (focus && s.session.paused)}
              {...(viewport && { viewBox: viewBox(viewport.value, MAP_FRAME) })}
            />
            {/* While the per-cell preview is still routing, its next pass on the next frame. */}
            {pass && !pass.done && gainsTick && <NextFrame tick={gainsTick} at={gainsTick.value} />}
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
            <Inspector state={drawn} rates={rates} inspected={selected ?? glanced ?? HEART} idle={(selected ?? glanced) === null} dispatch={dispatch} now={now} onPath={(path) => (inspected.value = path)} />
            {bivouac ? (
              // The bivouac's column (spec 13): the Queen row, spent here and nowhere else.
              <section class="panel bivouac-panel" aria-label="Bivouac">
                <QueenRow state={s} dispatch={dispatch} now={now} onSelect={(item) => (inspected.value = item)} onPreview={glimpse} />
                {/* The vows, taken and set aside here and nowhere else, once a hive has conquered every cell it maps (spec 17). */}
                {shows.has('vows') && <VowRow state={s} dispatch={dispatch} now={now} onSelect={(vow) => (inspected.value = vow)} onPreview={glimpse} />}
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
                  onElementHover={(element) => hoveredReadout && (hoveredReadout.value = element && { kind: 'element', element })}
                  onSignHover={(sign) => hoveredReadout && (hoveredReadout.value = sign && { kind: 'sign', sign })}
                  decans={shows.has('decans')}
                  selected={selected !== null && (isElementLevel(selected) || isSign(selected) || isDecan(selected)) ? selected : null}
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
