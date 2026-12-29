/**
 * What changed hands, kept for the hive screen (ADR 0025, Won and lost):
 * the last cell worth naming (a deposit, a demon or a heart) taken or lost,
 * for the few seconds it is named under the map. The session line's ticks
 * are the engine's (`sessionTicks`), kept in the save. Found by comparing
 * the map's sides with the last frame's, as the map's flourishes are
 * (`flourish.ts`); what stood at the first frame, or on other
 * ground (another shell's, or a fresh start on the same one; #471), stands already. UI state, never saved. Pure: the screen keeps the last answer.
 */
import { elapsedSeconds, demonsOf, HEART, heartOf, shellOf, type GameState, type Side } from '../engine/engine';

/** A change worth naming, in words, and the wall ms it happened. */
export interface Named {
  readonly id: number;
  readonly won: boolean;
  readonly text: string;
  readonly since: number;
}

export interface Happenings {
  /** The ground compared: its map's seed. */
  readonly ground: number;
  readonly sides: Readonly<Record<string, Side>>;
  readonly named: Named | null;
  readonly next: number;
}

/** How long a change stays named, wall ms: about four seconds. */
export const NAMED_MS = 4000;
/** How far the session has run, in seconds: a focus session's running time, a breather's elapsed; 0 in tending. */
export const ranFor = (state: GameState): number => (state.session.mode === 'breather' ? (state.breather?.elapsed ?? 0) : elapsedSeconds(state));

/** What a cell that changed hands is, if it is worth naming: a heart, a demon of the shell's, a deposit, or both of those. Null for plain ground. */
export function nameOf(state: GameState, key: string): string | null {
  const shell = shellOf(state);
  if (key === HEART) return 'the Heart';
  if (key === heartOf(shell)) return `${shell.name}’s heart`;
  const demon = demonsOf(shell)[key];
  const y = state.map.cells[key]?.yield ?? 1;
  const parts = [demon ? `a ${demon[0]!.toUpperCase()}${demon.slice(1)}` : null, y > 1 ? `${demon ? '' : 'a '}deposit ×${y}` : null].filter((p) => p !== null);
  return parts.length > 0 ? parts.join(' · ') : null;
}

const sidesOf = (state: GameState): Record<string, Side> => Object.fromEntries(Object.entries(state.map.cells).map(([k, c]) => [k, c.side]));

/** The happenings at wall time `now` (ms), after `last` (null at the first frame). */
export function happen(last: Happenings | null, state: GameState, now: number): Happenings {
  const ground = state.map.seed;
  if (last === null || last.ground !== ground) return { ground, sides: sidesOf(state), named: null, next: last?.next ?? 0 };
  let { named, next } = last;
  let changed = false;
  if (named !== null && now - named.since >= NAMED_MS) [named, changed] = [null, true];
  const cells = state.map.cells;
  let turned = false;
  for (const key in cells) {
    const side = cells[key]!.side;
    const was = last.sides[key];
    if (was === undefined || was === side) continue;
    turned = true;
    const won = side === 'hive';
    const what = nameOf(state, key);
    if (what !== null) named = { id: next++, won, text: `${won ? 'Took' : 'Lost'} ${what}`, since: now };
  }
  if (!turned && !changed) return last;
  return { ground, sides: turned ? sidesOf(state) : last.sides, named, next };
}

/** The seconds the session's line is ruled over, for placing a tick: a planned session's plan, or its running time once that is past it; an untimed session's running time, to the next half hour; a breather's length. */
export function ruledSeconds(state: GameState): number {
  if (state.session.mode === 'breather') return Math.max(1, state.breather?.length ?? 1);
  const ran = elapsedSeconds(state);
  const { minutes } = state.session;
  return minutes === null ? Math.max(1, Math.ceil(ran / 1800)) * 1800 : Math.max(minutes * 60, ran, 1);
}
