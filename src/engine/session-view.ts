/**
 * A running session's readings (ADR 0024, #370; ADR 0025, Focus keeps the
 * panel, #386): the cells the hive has gained and lost since the focus
 * session began or the breather was taken, counted as the return report
 * will count them (`reportStart`), and how far the session has run of its
 * length. The full tally is the return report's. The UI only renders them.
 * Pure.
 */
import { elapsedSeconds } from './focus';
import { reportStart } from './report';
import { fallen } from './front';
import { breatherRate } from './rates';
import { playing } from './second-hive';
import type { HandChange } from './hive-state';
import type { FirstHalf, GameState, ReportStart } from './state';

/** A run on the session's line: the hive as it stood when the run began (or took over from the other), the half that other played, and whether it is a breather's. */
interface Run {
  readonly from: ReportStart;
  readonly half?: FirstHalf | undefined;
  readonly breather: boolean;
}

/** The session's run, or null in tending and in a session from a save that kept no start. */
const runOf = ({ session: { mode, from, half } }: GameState): Run | null => (mode === 'tending' || !from ? null : { from, half, breather: mode === 'breather' });

/**
 * The cells the hive has taken and lost since the session began (a focus
 * session or a breather; `state.session.from`), by the hive that played first in it too: the short reading beside the session's clock (ADR 0025, Focus
 * keeps the panel). Both 0 in tending and in a session from a save that kept
 * no start.
 */
export function sessionCells(state: GameState): Cells {
  const { from, half } = state.session;
  return from ? cellsOf(state, from, half) : { gained: 0, lost: 0 };
}

interface Cells {
  readonly gained: number;
  readonly lost: number;
}

/** The cells taken and lost from `from` to now, and in the half before it. */
function cellsOf(state: GameState, from: ReportStart, half: FirstHalf | undefined): Cells {
  const now = reportStart(state);
  const [taken, lost] = half ? [half.to.cellsTaken - half.from.cellsTaken, half.to.cellsLost - half.from.cellsLost] : [0, 0];
  return { gained: taken + now.cellsTaken - from.cellsTaken, lost: lost + now.cellsLost - from.cellsLost };
}

/** A cell that changed hands, as the session's line places it: its step, which way it went, its cell where that is kept, and how far into the run it happened, in seconds. */
export interface RunTick extends HandChange {
  readonly at: number;
}

/** How long the first hive played of the run, in steps; 0 with one. */
const halfSteps = (half: FirstHalf | undefined): number => (half ? half.to.played - half.from.played : 0);

/** Seconds of the run a number of steps takes: one a second in focus, the breather's rate in a breather. */
const seconds = (run: Run, steps: number): number => (run.breather ? steps / breatherRate() : steps);

/**
 * A run's changes, each placed by the steps played to it and by nothing
 * else, so a tick stands still from the moment it is dropped. (By its share
 * of the time run so far, as it was, each crept on within a second and sprang
 * back as the next step played.)
 */
function ticksOf(state: GameState, run: Run): readonly RunTick[] {
  const { half, from } = run;
  const first = (half?.changes ?? []).map((c) => ({ ...c, at: seconds(run, c.step - half!.from.played) }));
  const since = state.hive.changes.filter((c) => c.step > from.played).map((c) => ({ ...c, at: seconds(run, halfSteps(half) + c.step - from.played) }));
  return [...first, ...since];
}

/** The most changes the line marks, the latest: more than it has room for. */
const TICKS_DRAWN = 240;

/** How far into a run each heart taken during it fell, in seconds: the first hive's, then the one's that plays. */
function fallsOf(state: GameState, run: Run): readonly number[] {
  const { half, from } = run;
  const { fellAt } = state.hive;
  const now = fellAt !== null && fellAt > from.played && fallen(state) ? [seconds(run, halfSteps(half) + fellAt - from.played)] : [];
  const before = half ? (half.fellAt ?? half.to.played) - half.from.played : 0;
  return before > 0 ? [seconds(run, before), ...now] : now;
}

/**
 * The cells that changed hands since the session began, each with how far
 * into its run it happened, in seconds (a focus session's running time, a
 * breather's elapsed): the ticks on the session's line (ADR 0025, Won and
 * lost). Read from the hive's saved changes, so a reload keeps them.
 * Each keeps its cell's key where the save kept it (from version 25, #400),
 * for the tick to point to its cell; one on a shell that has fallen since
 * keeps none, as its cell is not on the map.
 * None in tending, and in a session from a save that kept no start.
 */
export function sessionTicks(state: GameState): readonly RunTick[] {
  const run = runOf(state);
  if (!run) return [];
  const before = run.half?.changes?.length ?? 0;
  return ticksOf(state, run).map((t, i) => (i < before ? { step: t.step, won: t.won, at: t.at } : t)).slice(-TICKS_DRAWN);
}

/**
 * Where a shell fell on the session's line (spec #400, The fall is
 * announced): how far into the run the last heart taken during it was taken,
 * in seconds; null with none, in tending, and in a session from a save that
 * kept no start.
 */
export function sessionFall(state: GameState): number | null {
  const run = runOf(state);
  return run ? (fallsOf(state, run).at(-1) ?? null) : null;
}

/** That the other hive took over in the run now playing (#606): the hive that played first, as it rests, the cells it has left to take, and how long ago, in seconds; null in tending, and where none has. */
export function tookOver(state: GameState): { readonly was: GameState; readonly left: number; readonly ago: number } | null {
  const run = runOf(state);
  if (!run?.half || !state.second?.hive) return null;
  const was = playing(state, state.second.hive);
  return { was, left: Object.values(was.map.cells).filter((c) => c.side === 'shell').length, ago: Math.max(0, seconds(run, state.hive.played - run.from.played)) };
}

/** A session or breather just ended, as the return report draws it: how long it ran, in seconds, its changes, all of them and those its line marks, where hearts fell, and when the other hive took over, null where none did. */
export interface EndedRun extends Cells {
  readonly seconds: number;
  readonly all: readonly RunTick[];
  readonly ticks: readonly RunTick[];
  readonly falls: readonly number[];
  readonly over: number | null;
}

/** The run the return report shows, whole; null with no report, or with one from a save that kept no start. */
export function reportRun(state: GameState): EndedRun | null {
  const r = state.report;
  if (!r?.from) return null;
  const run: Run = { from: r.from, half: r.half, breather: r.kind === 'breather' };
  const all = ticksOf(state, run);
  const falls = fallsOf(state, run);
  // Time not credited (`Not working`) played nothing, so what is left is never shorter than its last change but by a part of a second.
  const ran = Math.max(1, r.kind === 'session' ? r.credited : r.seconds, ...all.map((t) => t.at), ...falls, r.half ? seconds(run, halfSteps(r.half)) : 0);
  return { seconds: ran, all, ticks: all.slice(-TICKS_DRAWN), falls, over: r.half ? seconds(run, halfSteps(r.half)) : null, ...cellsOf(state, r.from, r.half) };
}

/**
 * How far the session has run of its length, from 0 to 1: a planned focus
 * session's running time over its plan, full from the plan on (overrun); a
 * breather's time over its length. Null where there is no length to run: an
 * untimed session, and tending.
 */
export function sessionRun(state: GameState): number | null {
  const s = state.session;
  if (s.mode === 'focus') return s.minutes === null ? null : Math.min(1, elapsedSeconds(state) / (s.minutes * 60));
  if (s.mode === 'breather' && state.breather) return state.breather.length > 0 ? Math.min(1, state.breather.elapsed / state.breather.length) : 1;
  return null;
}
