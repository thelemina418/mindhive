import type { ReadonlySignal, Signal } from '@preact/signals';
import { fmt, fmtRate } from '../engine/num';
import { showsFinale, absorbedShare, breatherLength, canSwarm, CATALOGUE, disclosure, goal, hasUnseen, hiveRates, isBreather, isFree, jellyGain, keyOf, pointsLit, readyToTend, remaining, stoneMadeBy, stoneStage, remainingSeconds, remainingSigils, type Action, type Concept, type GameState, type Hex, type SigilKind, type Variety } from '../engine/engine';
import { HiveMap } from './HiveMap';
import { AllowanceReadout } from './AllowanceReadout';
import { Inspector, inspectedCell, type Inspected } from './Inspector';
import { LevelBar } from './LevelBar';
import { PlanetPanel } from './PlanetPanel';
import { ZodiacRow } from './ZodiacRow';
import { QueenRow } from './QueenRow';
import { DecanRow } from './DecanRow';
import { ConquestBar } from './ConquestBar';
import { fillsStone, StoneBar } from './Stone';
import { BeginFlowDialog, openDraft, type BeginDraft } from './BeginFlowDialog';
import { SwarmDialog } from './SwarmDialog';
import { AutoSwarmControl } from './AutoSwarm';
import { Finale } from './Finale';
import { BreatherSummary, SessionSummary } from './SessionSummary';
import { Grimoire } from './Grimoire';
import { SaveControls, type SaveControlsProps } from './SaveControls';
import { AlmanacView } from './Almanac';
import { localDayKey } from './host';
import { wholeMinutes } from './format';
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
  /** The cell, sign, decan, Queen item or path shown in the Inspector, set by any click on one: UI state, never saved. */
  inspected: Signal<Inspected | null>;
  /** The Begin flow dialog's choices while it is open, else null: UI state, never saved. */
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
  /** Export and import of the save, shown in the Almanac. */
  saves?: SaveControlsProps;
  /** The local day of a wall-clock time, for the Almanac. Defaults to the browser's calendar day. */
  localDay?: LocalDay;
}

export type { Inspected } from './Inspector';

/** The views the screen can show. */
export type View = 'hive' | 'almanac' | 'grimoire';

/** The flow countdown as `M:SS`, rounded up to the whole second; minutes run past 60. */
export function timer(seconds: number): string {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

/** A glyph picked up from the allowance, a sigil from its allowance, or whatever is on a cell of the hive. */
export type Picked =
  | { readonly from: 'allowance'; readonly variety: Variety }
  | { readonly from: 'sigils'; readonly sigil: SigilKind }
  | { readonly from: 'cell'; readonly cell: Hex };

export function App({ state, dispatch, now, picked, drag, inspected, begin, view, entry, swarming, saves, localDay = localDayKey }: AppProps) {
  const s = state.value;
  // The first Stone made (#53): the finale takes the whole screen until left.
  if (showsFinale(s)) return <Finale dispatch={dispatch} now={now} />;
  // What the game has disclosed so far (03-cadence.md, the first screen).
  const shows = new Set(disclosure(s));
  const back = () => view && (view.value = 'hive');
  if (view?.value === 'almanac' && shows.has('almanac')) {
    // A planning view with no effect on the hive; export and import live here, off the first screen.
    return (
      <section class="almanac" aria-label="Almanac">
        <h2>Almanac</h2>
        <AlmanacView state={s} dispatch={dispatch} now={now} localDay={localDay} />
        {saves && <SaveControls {...saves} />}
        <button type="button" onClick={back}>
          Hive
        </button>
      </section>
    );
  }
  if (view?.value === 'grimoire' && shows.has('grimoire')) {
    return <Grimoire state={s} entry={entry} dispatch={dispatch} now={now} onBack={back} />;
  }
  // Placement is locked outside tending: nothing is picked, nothing dispatched.
  const tending = s.session.mode === 'tending';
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
  const placeOrMove = (glyph: Picked, cell: Hex) =>
    dispatch(
      glyph.from === 'allowance'
        ? { type: 'place', variety: glyph.variety, cell, at: now() }
        : glyph.from === 'sigils'
          ? { type: 'placeSigil', sigil: glyph.sigil, cell, at: now() }
          : isFree(s.hive, cell)
          ? { type: 'move', from: glyph.cell, to: cell, at: now() }
          : { type: 'swap', a: glyph.cell, b: cell, at: now() },
    );

  const onCell = (cell: Hex) => {
    // Any click on a cell inspects it, in every mode; picking and placing follow.
    inspected.value = cell;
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
      const same = held?.from === 'cell' && keyOf(held.cell) === keyOf(cell);
      picked.value = same ? null : { from: 'cell', cell };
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

  /** Releasing a drag from the hive over the allowance takes the glyph off, back into it. */
  const onReturn = () => {
    const source = tending ? drag.value : null;
    if (source?.from !== 'cell') return;
    dispatch({ type: 'remove', cell: source.cell, at: now() });
    picked.value = null;
  };

  const flow = s.session.mode === 'flow';
  const send = (type: 'pause' | 'resume' | 'endFlow') => () => dispatch({ type, at: now() });
  // Any release ends the drag; a release over a cell has already been handled.
  const endDrag = () => (drag.value = null);
  // The rates of the mode producing now; tending shows what flow would make.
  const selected = inspected.value;
  const selectedCell = selected === null ? null : inspectedCell(selected);
  const rates = hiveRates(s, s.session.mode === 'breather' ? 'breather' : 'flow');
  // The length the banked breather would run, Resh included, or null with none banked.
  const breather = breatherLength(s);
  // Begin flow waits on disclosure; the flow screen hides it anyway.
  const hideBegin = !shows.has('beginFlow');
  const dialog = tending && !hideBegin && begin.value;
  const answer = (working: boolean) => () => dispatch({ type: 'answerHonesty', working, at: now() });
  // The Swarm button beside the Goal, and its confirmation, only while a swarm is possible.
  const swarmable = shows.has('swarm') && canSwarm(s);
  return (
    <main class="hive" onPointerUp={endDrag} onPointerCancel={endDrag}>
      <p class="readout">Honey · {fmt(s.honey)}</p>
      {shows.has('spirit') && <p class="readout">Spirit · {fmtRate(rates.spirit)} qi/s at the Heart</p>}
      {shows.has('jelly') && <p class="readout">Royal jelly · {fmt(s.royalJelly)}</p>}
      {tending && shows.has('goal') && <p class="goal">{goal(s)}</p>}
      {swarmable && (
        <button type="button" class="swarm-button" onClick={() => swarming && (swarming.value = true)}>
          {`Swarm · ${fmt(jellyGain(s))} jelly`}
        </button>
      )}
      {tending && shows.has('autoSwarm') && <AutoSwarmControl state={s} onOpen={() => (inspected.value = 'autoSwarm')} />}
      {swarmable && swarming?.value && <SwarmDialog state={s} open={swarming} dispatch={dispatch} now={now} />}
      {s.session.mode === 'flow' && <LevelBar state={s} />}
      {s.session.mode === 'flow' && shows.has('target') && <ConquestBar state={s} />}
      {/* The Stone's bar where the Conquest bar goes with no target, and beneath it otherwise (#52). */}
      {s.session.mode === 'flow' && shows.has('stone') && <StoneBar state={s} />}
      <HiveMap
        hive={s.hive}
        targetShare={s.hive.target ? absorbedShare(s, s.hive.target) : 0}
        supernalsLit={pointsLit(s)}
        stoneStages={fillsStone(s) ? stoneStage(s).index : null}
        picked={shown?.from === 'cell' ? shown.cell : null}
        inspected={selectedCell}
        available={(c) => shown !== null && canGo(shown, c)}
        onCell={onCell}
        onDragStart={(cell) => onDragStart({ from: 'cell', cell })}
        onDrop={onDrop}
        routes={tending ? [] : rates.routes}
        paths={tending ? [] : rates.paths}
        onPath={(path) => (inspected.value = path)}
      />
      {selected && <Inspector state={s} rates={rates} inspected={selected} dispatch={dispatch} now={now} />}
      {flow ? (
        // The flow screen never prompts: only what is ready, the countdown, Pause and End.
        <section class="flow" aria-label="Flow">
          <p class="readout">Ready to tend · {readyToTend(s)}</p>
          <p class="timer" role="timer">
            {timer(remainingSeconds(s))}
          </p>
          <button type="button" onClick={send(s.session.paused ? 'resume' : 'pause')}>
            {s.session.paused ? 'Resume' : 'Pause'}
          </button>
          <button type="button" onClick={send('endFlow')}>
            End
          </button>
        </section>
      ) : s.breather ? (
        // The calm screen: nothing to do but step away, and one quiet way back.
        <section class="breather" aria-label="Breather">
          <p class="calm">{`Step away. The hive is working. ${timer(s.breather.length - s.breather.elapsed)}`}</p>
          <button type="button" class="quiet" onClick={() => dispatch({ type: 'endBreather', at: now() })}>
            Return early
          </button>
        </section>
      ) : (
        <AllowanceReadout
          state={s}
          picked={shown?.from === 'allowance' ? shown.variety : shown?.from === 'sigils' ? shown.sigil : null}
          onPick={onPick}
          onDragStart={(variety) => onDragStart({ from: 'allowance', variety })}
          onPickSigil={onPickSigil}
          onDragSigil={(sigil) => onDragStart({ from: 'sigils', sigil })}
          returning={shown?.from === 'cell'}
          onReturn={onReturn}
        />
      )}
      {tending && shows.has('zodiac') && <ZodiacRow state={s} dispatch={dispatch} now={now} onSelect={(sign) => (inspected.value = sign)} autoBuy={shows.has('autoBuy')} />}
      {tending && shows.has('decans') && <DecanRow state={s} dispatch={dispatch} now={now} onSelect={(decan) => (inspected.value = decan)} />}
      {tending && shows.has('queen') && <QueenRow state={s} dispatch={dispatch} now={now} onSelect={(item) => (inspected.value = item)} />}
      {tending && shows.has('planets') && <PlanetPanel state={s} />}
      {s.honesty ? (
        <p class="honesty">
          Away {Math.max(1, wholeMinutes(s.honesty.awaySeconds))} min —{' '}
          <button type="button" onClick={answer(true)}>
            Working
          </button>
          {' · '}
          <button type="button" onClick={answer(false)}>
            Not working
          </button>
        </p>
      ) : (
        tending && (
          <>
            {/* The last result, shown beside the usual controls: no prompt stands between it and tending. */}
            {s.report &&
              (isBreather(s.report) ? <BreatherSummary result={s.report} made={stoneMadeBy(s, s.report.stone)} /> : <SessionSummary report={s.report} made={stoneMadeBy(s, s.report.stone)} />)}
            {dialog ? (
              <BeginFlowDialog state={s} draft={begin} dispatch={dispatch} now={now} />
            ) : (
              <>
                {hideBegin || (
                  <button type="button" onClick={() => (begin.value = openDraft(s))}>
                    Begin flow
                  </button>
                )}
                {breather !== null && (
                  <button type="button" onClick={() => dispatch({ type: 'takeBreather', at: now() })}>
                    {`Take breather · ${wholeMinutes(breather)} min`}
                  </button>
                )}
              </>
            )}
          </>
        )
      )}
      {tending && (shows.has('almanac') || shows.has('grimoire')) && (
        <nav class="entries" aria-label="Almanac and Grimoire">
          {shows.has('almanac') && (
            <button type="button" onClick={() => view && (view.value = 'almanac')}>
              Almanac
            </button>
          )}
          {shows.has('grimoire') && (
            // One quiet dot while any appeared entry is unseen; a reveal opens nothing.
            <button type="button" data-unseen={hasUnseen(s) || undefined} onClick={() => view && (view.value = 'grimoire')}>
              Grimoire
            </button>
          )}
        </nav>
      )}
    </main>
  );
}
