/**
 * Her push back as the player reads it (spec 09, Push back; The panel): her
 * alarm with what its next step brings, her next raid, and each of the
 * hive's cells of the front with its walls and whether the next raid is
 * bound for it. Shown only on a shell that sends raids. The rules are
 * `husks.ts`'s. Pure.
 */
import { raidOn, sendersOf, thinnedBy, wallsHeld } from './demon-rules';
import { alarmOf, alarmZero, byWax, huskTakes, raidEvery, raidSize, raidsOf, stands, wallsIn, waxOn, waxPrice } from './husks';
import { shellOf } from './shells';
import { huskPace, secondsAhead } from './rates';
import { regnumReach } from './regnum';
import { vowAlarm } from './vows';
import type { GameState } from './state';
import { stoodIn } from './work-rules';

/** Whether her alarm, her raids and the hive's wax show: the shell attempted sends raids (spec 09, The panel). */
export const showsWalls = (state: GameState): boolean => shellOf(state).raids !== null;

/** Her alarm now (`alarmOf`), Vigil's steps among it: 0 on a shell that sends no raids. */
export const alarm = (state: GameState): number => alarmOf(shellOf(state), state.map.cells, state.vows, regnumReach(shellOf(state), state.regnum));

/** The most her alarm can reach by the ground on this shell now: every step from the hive's start (Regnum's cells among it) to the cell beside her heart, Vigil's among them. */
export const alarmTop = (state: GameState): number => {
  const shell = shellOf(state);
  return Math.max(0, alarmZero(shell, regnumReach(shell, state.regnum)) - 1) + vowAlarm(state.vows);
};

/** One of the hive's cells a husk may strike, as the map and the Inspector read it: its walls standing whole, the share of the wall after them laid (null with none begun, or all it holds standing), what it holds, its wax, whether that stands a husk now, and whether the next raid, sent now, would strike it. */
export interface FrontWalls {
  readonly key: string;
  readonly full: number;
  readonly part: number | null;
  readonly holds: number;
  readonly wax: number;
  readonly stands: boolean;
  readonly next: boolean;
}

/** What a step of her alarm sets: the seconds between raids, the husks of one, the wax a husk takes (a wall's worth), and the honey a wax costs. */
export interface AlarmStep {
  readonly every: number;
  readonly size: number;
  readonly takes: number;
  readonly price: number;
}

/** Her alarm as read: its step now and what it sets, what the next step would, and the real seconds to her next raid. */
export interface AlarmReadout extends AlarmStep {
  readonly alarm: number;
  readonly next: AlarmStep;
  readonly due: number;
}

/** Her alarm now, with what its next step brings, each Vepar's husk counted among a raid's; null on a shell that sends no raids. */
export function alarmReadout(state: GameState): AlarmReadout | null {
  const { raids } = shellOf(state);
  if (raids === null) return null;
  const a = alarm(state);
  // Each husk of a raid strikes a different cell, so no more come than there are cells to strike.
  const order = byWax(shellOf(state), state.map.cells, state.wax);
  const vepars = sendersOf(shellOf(state), state.map.cells, state.woken);
  const size = (n: number): number => Math.max(1, raidOn(order, raidSize(raids, n), vepars).length);
  const step = (n: number): AlarmStep => ({ every: raidEvery(raids, n), size: size(n), takes: huskTakes(raids, n), price: waxPrice(n) });
  return { alarm: a, ...step(a), next: step(a + 1), due: secondsAhead(state, Math.max(0, state.husks.next) / huskPace(state)) };
}

/** Each of the hive's cells a husk may strike, in the order a raid strikes them (`byWax`), with its walls; none on a shell that sends no raids, and none once her heart has fallen. */
export function frontWalls(state: GameState): FrontWalls[] {
  const shell = shellOf(state);
  const raids = raidsOf(state);
  if (raids === null) return [];
  const a = alarm(state);
  const takes = huskTakes(raids, a);
  const thinned = thinnedBy(shell, state.map.cells);
  const { rampart: ramparts } = stoodIn(state.groundworks);
  const order = byWax(shell, state.map.cells, state.wax);
  const struck = new Set(raidOn(order, raidSize(raids, a), sendersOf(shell, state.map.cells, state.woken)).map((h) => h.target));
  return order.map((key) => {
    const wax = waxOn(state.wax, key);
    const holds = wallsHeld(thinned, key, ramparts);
    const full = wallsIn(wax, takes, holds);
    const part = full >= holds ? 0 : wax / takes - full;
    return { key, full, part: part > 1e-6 ? part : null, holds, wax, stands: stands(wax, takes), next: struck.has(key) };
  });
}
