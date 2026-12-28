/**
 * The ground played back (#594): how each cell of a shell changed hands, from
 * a start to an end, for the small map on the return report and on the sheet
 * that confirms a swarm. Nothing is kept for it but the changes the hive
 * already keeps (`hive.changes`) and, for a shell that fell with auto-swarm
 * on, the ground as it stood at the fall (`FirstHalf.held`): the ground at
 * the start is the ground at the end with each change undone. Pure.
 */
import type { HandChange } from './hive-state';
import { fallen } from './front';
import { reportRun } from './session-view';
import type { FirstHalf, GameState } from './state';
import type { ShellId } from './shells';

/** A change as it is played back: its cell, which way it went, and when, in seconds from the start. */
export interface ReplayChange {
  readonly at: number;
  readonly won: boolean;
  readonly cell: string;
}

/** The part of a playback on one shell: the cells the hive held as it began, what changed hands, and when it ends, in seconds from the playback's start. */
export interface Stretch {
  readonly shell: ShellId;
  readonly held: ReadonlySet<string>;
  readonly changes: readonly ReplayChange[];
  readonly until: number;
}

/** A playback: how long it covers, in seconds, and its stretches in order, one a shell. */
export interface Replay {
  readonly seconds: number;
  readonly stretches: readonly Stretch[];
}

/** A whole hive's: the time it played, the cells it took and lost, and when the shell's heart was taken, in seconds from the start, null while it stands. */
export interface HiveReplay extends Replay {
  readonly shell: ShellId;
  readonly played: number;
  readonly gained: number;
  readonly lost: number;
  readonly fell: number | null;
}

/** The cells the hive holds. */
export const heldNow = (state: GameState): string[] => Object.entries(state.map.cells).flatMap(([key, c]) => (c.side === 'hive' ? [key] : []));

/** A stretch that ended holding `end`; null where a change kept no cell (a save from before version 25). */
function stretch(shell: ShellId, end: Iterable<string>, changes: readonly (HandChange & { readonly at: number })[], until: number): Stretch | null {
  const held = new Set(end);
  const played: ReplayChange[] = [];
  for (const { cell, won, at } of [...changes].reverse()) {
    if (cell === undefined) return null;
    if (won) held.delete(cell);
    else held.add(cell);
    played.push({ at, won, cell });
  }
  return { shell, held, changes: played.reverse(), until };
}

/** The session or breather the return report shows, played back; null with no report, or with one from a save that kept too little. */
export function sessionReplay(state: GameState): Replay | null {
  const run = reportRun(state);
  const half = state.report?.half;
  if (run === null || (half !== undefined && half.held === undefined)) return null;
  const { all, seconds } = run;
  const before = half?.changes?.length ?? 0;
  const first = half ? stretch(half.shell, half.held!, all.slice(0, before), run.falls[0]!) : undefined;
  const last = stretch(state.ladder.shell, heldNow(state), all.slice(before), seconds);
  return first === null || last === null ? null : { seconds, stretches: first ? [first, last] : [last] };
}

/** A hive's life of `played` steps on `shell`, ended holding `end`. The changes kept may not reach back to its first (`CHANGES_KEPT`): it is then played from the first there is. */
function lifeOf(shell: ShellId, end: Iterable<string>, kept: readonly HandChange[], played: number, gained: number, lost: number, fellAt: number | null): HiveReplay | null {
  if (kept.length === 0) return null;
  const from = kept.length < gained + lost ? kept[0]!.step - 1 : 0;
  const seconds = played - from;
  const only = stretch(shell, end, kept.map((c) => ({ ...c, at: c.step - from })), seconds);
  return only && { shell, played, gained, lost, fell: fellAt === null ? null : fellAt - from, seconds, stretches: [only] };
}

/** The hive as it stands, played back whole; null where nothing has changed hands. */
export function hiveReplay(state: GameState): HiveReplay | null {
  const { changes, played, cellsTaken, cellsLost, fellAt } = state.hive;
  return lifeOf(state.ladder.shell, heldNow(state), changes, played, cellsTaken, cellsLost, fallen(state) ? fellAt : null);
}

/** The hive that swarmed by itself, played back whole to the fall; null where the half kept too little. */
const halfReplay = ({ shell, held, before, changes, to }: FirstHalf): HiveReplay | null =>
  held === undefined ? null : lifeOf(shell, held, [...(before ?? []), ...(changes ?? [])], to.played, to.cellsTaken, to.cellsLost, to.played);

/** The hive whose shell fell in the session the return report shows, whole: the one it swarmed from, else the one it is on; null where none fell. */
export function fallReplay(state: GameState): HiveReplay | null {
  const r = state.report;
  if (r?.from === undefined) return null;
  if (r.half) return halfReplay(r.half);
  return (state.hive.fellAt ?? 0) > r.from.played && fallen(state) ? hiveReplay(state) : null;
}

/** The cells the hive holds in `stretch` at `at` seconds. */
export function heldAt({ held, changes }: Stretch, at: number): ReadonlySet<string> {
  const now = new Set(held);
  for (const c of changes) {
    if (c.at > at) break;
    if (c.won) now.add(c.cell);
    else now.delete(c.cell);
  }
  return now;
}

/** The stretch playing at `at` seconds. */
export const stretchAt = ({ stretches }: Replay, at: number): Stretch => stretches.find((s) => at < s.until) ?? stretches.at(-1)!;
