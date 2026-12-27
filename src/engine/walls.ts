/**
 * The shell's push back as the player reads it (spec 09, Push back; The panel): the shell's
 * unrest with what its next step brings, its next surge, and each of the
 * hive's cells of the front with its walls and whether the next surge is
 * bound for it. Shown only on a shell that sends surges. The rules are
 * `husks.ts`'s. Pure.
 */
import { surgeOn, sendersOf, thinnedBy, wallsHeld } from './demon-rules';
import { unrestOf, unrestZero, byWax, huskTakes, surgeEvery, surgeSize, surgesOf, stands, wallsIn, waxOn, waxPrice } from './husks';
import { actingNow } from './hero-rules';
import { distance, heartOf, neighbours } from './map';
import { shellOf } from './shells';
import { huskPace, realSeconds, secondsAhead } from './rates';
import { regnumReach } from './regnum';
import { vowUnrest } from './vows';
import type { GameState } from './state';
import { stoodOf } from './work-rules';

/** Whether the shell's unrest, its surges and the hive's wax show: the shell attempted sends surges (spec 09, The panel). */
export const showsWalls = (state: GameState): boolean => shellOf(state).surges !== null;

/** The shell's unrest now (`unrestOf`), Vigil's steps among it: 0 on a shell that sends no surges. */
export const unrest = (state: GameState): number => unrestOf(shellOf(state), state.map.cells, state.vows, regnumReach(shellOf(state), state.regnum));

/** The most the shell's unrest can reach by the ground on this shell now: every step from the hive's start (Regnum's cells among it) to the cell beside its heart, Vigil's among them. */
export const unrestTop = (state: GameState): number => {
  const shell = shellOf(state);
  return Math.max(0, unrestZero(shell, regnumReach(shell, state.regnum)) - 1) + vowUnrest(state.vows);
};

/** The shell's unrest once the hive takes its cell `key`, and what it then sets: a step higher nearer the heart than any held, lower where a rousing Amdusias stood. Null where taking it changes nothing, at the shell's heart, and on a shell that sends no surges. */
export function unrestAfter(state: GameState, key: string): (UnrestStep & { readonly unrest: number }) | null {
  const shell = shellOf(state);
  const cell = state.map.cells[key];
  const surges = surgesOf(state);
  if (surges === null || cell?.side !== 'shell' || key === heartOf(shell)) return null;
  const cells = { ...state.map.cells, [key]: { ...cell, side: 'hive' as const } };
  const after = unrestOf(shell, cells, state.vows, regnumReach(shell, state.regnum));
  if (after === unrest(state)) return null;
  // The husks a surge would find a cell to strike: its Vepars', and its own.
  const size = Math.max(1, surgeOn(byWax(shell, cells, state.wax), surgeSize(surges, after), sendersOf(shell, cells, state.woken)).length);
  return { unrest: after, every: surgeEvery(surges, after), size, takes: huskTakes(surges, after), price: waxPrice(after) };
}

/** How near the shell's heart the hive has come, along the ground: its nearest held cell, or where it began. */
const nearestOf = (state: GameState): number => {
  const shell = shellOf(state);
  const held = Object.entries(state.map.cells).filter(([, cell]) => cell.side === 'hive');
  return Math.min(unrestZero(shell, regnumReach(shell, state.regnum)), ...held.map(([key]) => distance(shell, key, heartOf(shell))));
};

/** `unrestAfter` where the player may ask it: on a cell of the shell's beside a held one, or a step nearer its heart than the hive has come. Null deeper in, where much ground falls first. */
export function stirs(state: GameState, key: string): ReturnType<typeof unrestAfter> {
  const shell = shellOf(state);
  const near = neighbours(shell, key).some((n) => state.map.cells[n]?.side === 'hive') || distance(shell, key, heartOf(shell)) === nearestOf(state) - 1;
  return near ? unrestAfter(state, key) : null;
}

/**
 * The line whose crossing stirs the shell (spec 09, #550): each edge between a
 * cell as near the shell's heart as the hive has come, along the ground, and
 * one of the shell's a step nearer, whose taking raises its unrest. Every
 * cell short of it can be taken without. Empty where no surge comes, and once
 * only the heart lies past it.
 */
export function thornsOf(state: GameState): readonly { readonly from: string; readonly to: string }[] {
  if (surgesOf(state) === null) return [];
  const shell = shellOf(state);
  const cells = state.map.cells;
  const heart = heartOf(shell);
  const far = (key: string): number => distance(shell, key, heart);
  const reached = nearestOf(state);
  const now = unrest(state);
  const past = Object.keys(cells).filter((key) => cells[key]!.side === 'shell' && far(key) === reached - 1 && (unrestAfter(state, key)?.unrest ?? now) > now);
  return past.flatMap((to) => neighbours(shell, to).filter((from) => cells[from] !== undefined && far(from) === reached).map((from) => ({ from, to })));
}

/** One of the hive's cells a husk may strike, as the map and the Inspector read it: its walls standing whole, the share of the wall after them laid (null with none begun, or all it holds standing), what it holds, its wax, whether it stands a husk now, by that or under a Sanctuary, and whether the next surge, sent now, would strike it. */
export interface FrontWalls {
  readonly key: string;
  readonly full: number;
  readonly part: number | null;
  readonly holds: number;
  readonly wax: number;
  readonly stands: boolean;
  readonly next: boolean;
}

/** What a step of the shell's unrest sets: the seconds between surges, the husks of one, the wax a husk takes (a wall's worth), and the honey a wax costs. */
export interface UnrestStep {
  readonly every: number;
  readonly size: number;
  readonly takes: number;
  readonly price: number;
}

/** The shell's unrest as read: its step now and what it sets, what the next step would, the real seconds to its next surge, those a Stillness holds it for among them, and how far through the wait for it the shell is, 0 to 1. */
export interface UnrestReadout extends UnrestStep {
  readonly unrest: number;
  readonly next: UnrestStep;
  readonly due: number;
  readonly through: number;
}

/** The shell's unrest now, with what its next step brings, each Vepar's husk counted among a surge's; null on a shell that sends no surges. */
export function unrestReadout(state: GameState): UnrestReadout | null {
  const { surges } = shellOf(state);
  if (surges === null) return null;
  const a = unrest(state);
  // Each husk of a surge strikes a different cell, so no more come than there are cells to strike.
  const order = byWax(shellOf(state), state.map.cells, state.wax);
  const vepars = sendersOf(shellOf(state), state.map.cells, state.woken);
  const { free } = actingNow(state).wax;
  const size = (n: number): number => Math.max(1, surgeOn(order, surgeSize(surges, n), vepars).length);
  const step = (n: number): UnrestStep => ({ every: surgeEvery(surges, n), size: size(n), takes: huskTakes(surges, n), price: free ? 0 : waxPrice(n) });
  const due = secondsAhead(state, (state.hero?.uses.stillness?.left ?? 0) + Math.max(0, state.husks.next) / huskPace(state));
  const whole = realSeconds(state, surgeEvery(surges, a) / huskPace(state));
  return { unrest: a, ...step(a), next: step(a + 1), due, through: Math.max(0, Math.min(1, 1 - due / whole)) };
}

/** Each of the hive's cells a husk may strike, in the order a surge strikes them (`byWax`), with its walls; none on a shell that sends no surges, and none once its heart has fallen. */
export function frontWalls(state: GameState): FrontWalls[] {
  const shell = shellOf(state);
  const surges = surgesOf(state);
  if (surges === null) return [];
  const a = unrest(state);
  const takes = huskTakes(surges, a);
  const thinned = thinnedBy(shell, state.map.cells);
  const { sanctuary: safe, wax: buttress } = actingNow(state);
  const { rampart: ramparts } = stoodOf(state);
  const order = byWax(shell, state.map.cells, state.wax);
  const struck = new Set(surgeOn(order, surgeSize(surges, a), sendersOf(shell, state.map.cells, state.woken)).map((h) => h.target));
  return order.map((key) => {
    const wax = waxOn(state.wax, key);
    const holds = wallsHeld(thinned, key, ramparts, buttress.walls);
    const full = wallsIn(wax, takes, holds);
    const part = full >= holds ? 0 : wax / takes - full;
    return { key, full, part: part > 1e-6 ? part : null, holds, wax, stands: safe.has(key) || stands(wax, takes), next: struck.has(key) };
  });
}
