/**
 * What would move a front no cell of which is falling (#525): the fewest
 * more soldiers, or the fewest more melissae, with which some cell of it
 * would wear faster than it recovers; or, where their building has no room
 * for so many, the building to raise and by how many levels. Read through
 * the rules the strike is planned by (`strike.ts`), so what it names does
 * move the front. Pure.
 */
import { buildingsHere } from './buildings';
import { armsInput } from './hive';
import { trainerOf, workingNow, type Workings } from './levers';
import { shellOf } from './shells';
import { sentOver, sighted, type Arms, type StrikePlan } from './strike';
import { TUNING } from './tuning';
import type { BuildingKind, GameState } from './state';

/** The castes that wear the shell's ground. */
export type Arm = keyof Arms;

/** What would move the front: so many more of a caste, or its building so many levels higher. */
export type Unstall = { readonly caste: Arm; readonly more: number } | { readonly raise: BuildingKind; readonly levels: number };

/** Whether any cell of the front is falling, or worn open, under `plan`: bees are sent only to cells they beat. */
const moves = (plan: StrikePlan, hold: (key: string) => number): boolean => plan.front.some((c) => !c.barred && (c.strike + c.magic > 0 || hold(c.key) <= 0));

/**
 * The fewest from 1 to `most` that `works`; null when `most` itself doesn't.
 * Found by halving, so where fewer work and more in between don't it is one
 * that works with one fewer that doesn't.
 */
function fewest(most: number, works: (n: number) => boolean): number | null {
  if (most < 1 || !works(most)) return null;
  let [no, yes] = [0, most];
  for (let n = 1; n < most; n *= 2) {
    if (works(n)) {
      yes = n;
      break;
    }
    no = n;
  }
  while (yes - no > 1) {
    const mid = Math.floor((no + yes) / 2);
    if (works(mid)) yes = mid;
    else no = mid;
  }
  return yes;
}

/** How many more of each arm would move the front with the buildings working as `works`, up to their room; one that wouldn't is left out. */
function byArm(state: GameState, works: Workings, arms: readonly Arm[]): readonly { caste: Arm; more: number }[] {
  const input = armsInput(state, works);
  const seen = sighted(shellOf(state), state.map.cells, input);
  const { trained } = state.hive;
  return arms.flatMap((caste) => {
    const more = fewest(works[trainerOf(caste)].room - trained[caste], (n) => moves(sentOver(seen, { ...trained, [caste]: trained[caste] + n }, input), input.hold));
    return more === null ? [] : [{ caste, more }];
  });
}

/** What would move the front now: null while a cell of it is falling, and where nothing within `stall.levels` levels of either building would. The fewer bees win, then the fewer levels; soldiers a tie. */
export function unstall(state: GameState): Unstall | null {
  const works = workingNow(state);
  const now = armsInput(state, works);
  if (moves(sentOver(sighted(shellOf(state), state.map.cells, now), state.hive.trained, now), now.hold)) return null;
  const here = buildingsHere(state);
  const arms = (['soldiers', 'melissae'] as const).filter((c) => here.includes(trainerOf(c)));
  const [most] = [...byArm(state, works, arms)].sort((a, b) => a.more - b.more);
  if (most !== undefined) return most;
  for (let levels = 1; levels <= TUNING.stall.levels; levels++) {
    for (const caste of arms) {
      const raise = trainerOf(caste);
      const up = { ...state, buildings: { ...state.buildings, [raise]: { level: state.buildings[raise].level + levels } } };
      if (moved(up, caste)) return { raise, levels };
    }
  }
  return null;
}

/** Whether the front moves once `caste`'s building, as it stands in `state`, is full. */
function moved(state: GameState, caste: Arm): boolean {
  const works = workingNow(state);
  const input = armsInput(state, works);
  const full = { ...state.hive.trained, [caste]: Math.max(state.hive.trained[caste], works[trainerOf(caste)].room) };
  return moves(sentOver(sighted(shellOf(state), state.map.cells, input), full, input), input.hold);
}
