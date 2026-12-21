/**
 * The rules the 2-point talismans (spec 07, #428) and the 3-point ones
 * (#433) lay on the map: where each planet's stands, read once from the
 * talismans placed, for `play` and every readout alike (`sway.ts`). A
 * 2-point talisman is one rule on its area, its cell and the cells beside
 * it; a 3-point one makes its cell a landmark the rest of the game answers
 * to. Two of the same rule reaching a cell count once: a rule, not a step.
 * ☽'s 3-point one acts through the steps instead (`dreamWeight`). Pure.
 */
import { HEART, neighbours } from './map';
import { areaOf } from './talismans';
import type { Planet } from './planets';
import type { Shell } from './shells';
import type { Talisman, TalismanPoints } from './hive-state';

/** Where the talismans' rules hold now. */
export interface Rules {
  /** ☉'s 2-point: cells that give warmth as the Heart does. */
  readonly sources: readonly string[];
  /** ☉'s 3-point: cells whose shortest way of held cells to the Heart loses no warmth. */
  readonly ways: readonly string[];
  /** ☽'s 2-point, in a breather only: cells her husks pass over. */
  readonly passed: ReadonlySet<string>;
  /** ☿'s 2-point: cells whose taking raises no alarm, those beside it. */
  readonly quiet: ReadonlySet<string>;
  /** ☿'s 3-point: cells her husks strike before any other. */
  readonly lures: readonly string[];
  /** ♂'s 2-point: held cells whose soldiers strike her cells two away. */
  readonly far: ReadonlySet<string>;
  /** ♂'s 3-point: held cells with no cap on the soldiers striking across their edges. */
  readonly open: ReadonlySet<string>;
  /** ♃'s 2-point: cells whose building counts one level higher. */
  readonly lifted: ReadonlySet<string>;
  /** ♃'s 3-point: cells whose building costs no propolis. */
  readonly free: ReadonlySet<string>;
  /** ♄'s 2-point: cells where a wall emptied keeps its scaffold. */
  readonly kept: ReadonlySet<string>;
  /** ♄'s 3-point: cells that give their wax first for a husk striking beside them. */
  readonly shields: readonly string[];
  /** ♀'s 2-point: cells worked as a deposit. */
  readonly deposits: ReadonlySet<string>;
  /** ♀'s 3-point: cells whose comb sets a floor for every other held deposit's. */
  readonly floors: readonly string[];
}

/** No rule anywhere. */
export const NO_RULES: Rules = {
  sources: [],
  ways: [],
  passed: new Set(),
  quiet: new Set(),
  lures: [],
  far: new Set(),
  open: new Set(),
  lifted: new Set(),
  free: new Set(),
  kept: new Set(),
  shields: [],
  deposits: new Set(),
  floors: [],
};

/** The cells `planet`'s talismans of `points` stand on in `talismans`, each once, by key. */
export const cellsOf = (talismans: readonly Talisman[], planet: Planet, points: TalismanPoints): string[] =>
  [...new Set(talismans.filter((t) => t.planet === planet && t.points === points).map((t) => t.cell))].sort();

/** The rules `talismans` lay on `shell`'s map, ☽'s 2-point one only while `breather`. */
export function rulesOf(shell: Shell, talismans: readonly Talisman[], breather: boolean): Rules {
  if (!talismans.some((t) => t.points > 1)) return NO_RULES;
  const at = (planet: Planet, points: TalismanPoints): string[] => cellsOf(talismans, planet, points);
  const area = (planet: Planet): Set<string> => new Set(at(planet, 2).flatMap((k) => areaOf(shell, k)));
  return {
    sources: at('Sun', 2),
    ways: at('Sun', 3),
    passed: breather ? area('Moon') : new Set(),
    quiet: new Set(at('Mercury', 2).flatMap((k) => neighbours(shell, k))),
    lures: at('Mercury', 3),
    far: area('Mars'),
    open: new Set(at('Mars', 3)),
    lifted: area('Jupiter'),
    free: new Set(at('Jupiter', 3)),
    kept: area('Saturn'),
    shields: at('Saturn', 3),
    deposits: new Set(at('Venus', 2).filter((k) => k !== HEART)),
    floors: at('Venus', 3),
  };
}
