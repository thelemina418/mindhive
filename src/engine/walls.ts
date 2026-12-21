/**
 * The hive's walls as the player tends and reads them (spec 02, The tended
 * hive, Push back; spec 04, Orders, Walls to keep; #344): the walls-to-keep
 * order, her alarm with what its next step brings, her next husk, and each
 * of the hive's cells of the front with its walls. Shown only on a shell
 * that sends husks. The rules are `husks.ts`'s. Pure.
 */
import { thinnedBy, wallsCapOn } from './demon-rules';
import { alarmHeld, alarmOf, alarmSteps, alarmZero, huskOrder, huskStrike, struckable, huskEvery, huskTakes, scaffoldPrice, wallsCap, wallsFull, wallsKept, wallsOn } from './husks';
import { shellOf } from './shells';
import { huskPace } from './blessings';
import { vowAlarm } from './vows';
import { swayOf } from './sway';
import { levelsNow } from './talisman-rules';
import type { GameState, OrderReadout, Want } from './state';

/** Whether the wax section, her alarm and her husks show: the shell attempted sends husks (spec 04, The tended hive, Not settled: Disclosure). */
export const showsWalls = (state: GameState): boolean => shellOf(state).husks !== null;

/** Her alarm now (`alarmOf`), Vigil's steps among it: 0 on a shell that sends no husks. */
export const alarm = (state: GameState): number => alarmOf(shellOf(state), state.map.cells, state.vows, swayOf(state).alarm);

/** The most her alarm can reach on this shell now: every step from the hive's start (Regnum's cells among it) to the cell beside her heart, Vigil's among them, less Silentium's. */
export const alarmTop = (state: GameState): number => {
  const { step = 1, lower = 0, began = null } = swayOf(state).alarm;
  return Math.max(0, alarmSteps(alarmZero(shellOf(state), began) - 1, step) + vowAlarm(state.vows) - lower);
};

/** The walls every cell of the hive can hold now. */
export const wallsCapNow = (state: GameState): number => wallsCap(state.buildings, levelsNow(state));

/** Whether `setKeep` would change something: every wall a cell holds, or a whole number from 0, and not the one set, on a shell that sends husks. */
export const mayKeep = (state: GameState, keep: Want): boolean => showsWalls(state) && keep !== state.orders.keep && (keep === 'all' || (Number.isInteger(keep) && keep >= 0));

/** `state` with the walls kept on each cell of the front set: every wall a cell can hold, or the number named. */
export const setKeep = (state: GameState, keep: Want): GameState => ({ ...state, orders: { ...state.orders, keep } });

/** One of the hive's cells of the front as the map and the wax section read it: its walls standing full, those scaffolded, what it can hold, and whether its wax stands the next husk. */
export interface FrontWalls {
  readonly key: string;
  readonly full: number;
  readonly scaffolds: number;
  readonly holds: number;
  readonly wax: number;
  readonly stands: boolean;
}

/** Her alarm and her husks as read: the alarm, a husk's seconds apart and its wax now and at the next step, and the seconds to the next. */
export interface AlarmReadout {
  readonly alarm: number;
  readonly every: number;
  readonly takes: number;
  readonly next: { readonly every: number; readonly takes: number };
  readonly due: number;
  /** The steps held back through a breather under Resh, to come when it ends (spec 06, The paths' virtues): 0 otherwise. */
  readonly held: number;
}

/** Her alarm now, with what its next step brings; null on a shell that sends no husks. */
export function alarmReadout(state: GameState): AlarmReadout | null {
  const husks = shellOf(state).husks;
  if (husks === null) return null;
  const a = alarm(state);
  return {
    alarm: a,
    every: huskEvery(husks, a),
    takes: huskTakes(husks, a),
    next: { every: huskEvery(husks, a + 1), takes: huskTakes(husks, a + 1) },
    due: Math.max(0, state.husks.next) / huskPace(state),
    held: alarmHeld(shellOf(state), state.map.cells, state.vows, swayOf(state).alarm),
  };
}

/** The wax a husk striking `key` now takes: `huskTakes` at her alarm, ÷ ☽'s talismans there during a breather; 0 on a shell that sends no husks. */
export const huskTakesOn = (state: GameState, key: string): number => {
  const husks = shellOf(state).husks;
  return husks === null ? 0 : huskTakes(husks, alarm(state)) / swayOf(state).takes(key);
};

/** Each of the hive's cells of the front a husk may strike, in the order her husks take them (`huskOrder`: the least wax first, as the talismans' rules leave it), with its walls and whether a husk there now would leave it standing (♄'s 3-point talisman beside it counted); none on a shell that sends no husks. */
export function frontWalls(state: GameState): FrontWalls[] {
  const shell = shellOf(state);
  if (shell.husks === null) return [];
  const takes = huskTakes(shell.husks, alarm(state));
  const { takes: less, rules } = swayOf(state);
  const cap = wallsCapNow(state);
  const thinned = thinnedBy(shell, state.map.cells);
  const room = (k: string): number => wallsCapOn(cap, thinned, k);
  return huskOrder(shell, struckable(shell, state.map.cells), state.walls, rules).map((key) => {
    const w = wallsOn(state.walls, key);
    return { key, full: wallsFull(w), scaffolds: w.scaffolds, holds: room(key), wax: w.wax, stands: huskStrike(shell, state.walls, key, takes / less(key), rules, room).left !== null };
  });
}

/** The wax section's order readout: `Walls kept · every wall · 4`, or the number named and what it keeps of what a cell holds, `Walls kept · 5 · 4 of 4`. */
export function keepReadout(state: GameState): OrderReadout {
  const cap = wallsCapNow(state);
  const kept = wallsKept(state.orders.keep, cap);
  return { name: 'Walls kept', value: state.orders.keep === 'all' ? 'every wall' : String(state.orders.keep), effect: state.orders.keep === 'all' ? String(cap) : `${kept} of ${cap}` };
}

/** The honey the `n`th wall's scaffold costs now: 0 on a shell that sends no husks, where none is raised. */
export const scaffoldNow = (state: GameState, n: number): number => {
  const husks = shellOf(state).husks;
  return husks === null ? 0 : scaffoldPrice(husks, n, alarm(state));
};
