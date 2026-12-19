/**
 * What changed hands, kept for the hive screen (ADR 0025, Won and lost):
 * each cell taken or lost since the session began, for the ticks on the
 * session's line, and the last one worth naming (a deposit, an elite or a
 * heart) for the few seconds it is named under the map. Found by comparing
 * the map's sides with the last frame's, as the map's flourishes are
 * (`flourish.ts`); what stood at the first frame, or on another shell's
 * ground, stands already. A new session, or a breather, starts the ticks
 * again. UI state, never saved. Pure: the screen keeps the last answer.
 */
import { elapsedSeconds, elitesOf, HEART, heartOf, shellOf, type GameState, type Side } from '../engine/engine';

/** A cell that changed hands: won by the hive or lost to her, and how far into the session's run it was, in seconds. */
export interface Tick {
  readonly id: number;
  readonly won: boolean;
  readonly at: number;
}

/** A change worth naming, in words, and the wall ms it happened. */
export interface Named {
  readonly id: number;
  readonly won: boolean;
  readonly text: string;
  readonly since: number;
}

export interface Happenings {
  readonly shell: string;
  /** The session the ticks belong to: its mode and when it began. */
  readonly session: string;
  readonly sides: Readonly<Record<string, Side>>;
  readonly ticks: readonly Tick[];
  readonly named: Named | null;
  readonly next: number;
}

/** How long a change stays named, wall ms: about four seconds. */
export const NAMED_MS = 4000;
/** The most ticks kept: a session's line has no room for more. */
const MOST = 240;

/** How far the session has run, in seconds: a focus session's running time, a breather's elapsed; 0 in tending. */
export const ranFor = (state: GameState): number => (state.session.mode === 'breather' ? (state.breather?.elapsed ?? 0) : elapsedSeconds(state));

/** What a cell that changed hands is, if it is worth naming: a heart, an elite of hers, a deposit, or both of those. Null for plain ground. */
export function nameOf(state: GameState, key: string): string | null {
  const shell = shellOf(state);
  if (key === HEART) return 'the Heart';
  if (key === heartOf(shell)) return `${shell.name}’s heart`;
  const elite = elitesOf(shell)[key];
  const y = state.map.cells[key]?.yield ?? 1;
  const parts = [elite ? `a ${elite} elite` : null, y > 1 ? `${elite ? '' : 'a '}deposit ×${y}` : null].filter((p) => p !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
}

const sidesOf = (state: GameState): Record<string, Side> => Object.fromEntries(Object.entries(state.map.cells).map(([k, c]) => [k, c.side]));

/** The happenings at wall time `now` (ms), after `last` (null at the first frame). */
export function happen(last: Happenings | null, state: GameState, now: number): Happenings {
  const shell = shellOf(state).id;
  const session = `${state.session.mode}:${state.session.since ?? ''}`;
  if (last === null || last.shell !== shell) return { shell, session, sides: sidesOf(state), ticks: [], named: null, next: last?.next ?? 0 };
  let { ticks, named, next } = last;
  let changed = false;
  if (session !== last.session) [ticks, changed] = [[], true];
  if (named !== null && now - named.since >= NAMED_MS) [named, changed] = [null, true];
  const cells = state.map.cells;
  let turned = false;
  for (const key in cells) {
    const side = cells[key]!.side;
    const was = last.sides[key];
    if (was === undefined || was === side) continue;
    turned = true;
    const won = side === 'hive';
    ticks = [...ticks, { id: next++, won, at: ranFor(state) }].slice(-MOST);
    const what = nameOf(state, key);
    if (what !== null) named = { id: next++, won, text: `${won ? 'Took' : 'Lost'} ${what}`, since: now };
  }
  if (!turned && !changed) return last;
  return { shell, session, sides: turned ? sidesOf(state) : last.sides, ticks, named, next };
}

/** The seconds the session's line is ruled over, for placing a tick: a planned session's plan, or its running time once that is past it; an untimed session's running time, to the next half hour; a breather's length. */
export function ruledSeconds(state: GameState): number {
  if (state.session.mode === 'breather') return Math.max(1, state.breather?.length ?? 1);
  const ran = elapsedSeconds(state);
  const { minutes } = state.session;
  return minutes === null ? Math.max(1, Math.ceil(ran / 1800)) * 1800 : Math.max(minutes * 60, ran, 1);
}
