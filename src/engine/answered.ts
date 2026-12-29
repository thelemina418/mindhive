/**
 * What the shell pays for husks that die on wax (spec 09, Heroes; Pollen and
 * abilities): under a Riposte the front takes its strike again, and with
 * Burning wax each of the shell's cells beside where one died loses a share
 * of its full hold. A cell it wears open is taken in the next second. Split
 * from play.ts for its length.
 */
import type { Acting } from './acting';
import { neighbours } from './map';
import type { ShellCell } from './shell-cells';
import type { Shell } from './shells';
import type { StrikePlan } from './strike';

/** `cells` worn for the husks that died on the hive's cells `at`, a husk an entry, in place; whether anything was. */
export function answered(shell: Shell, cells: ReadonlyMap<string, ShellCell>, struck: StrikePlan, { riposte, burns }: Pick<Acting, 'riposte' | 'burns'>, at: readonly string[]): boolean {
  if (at.length === 0 || (riposte === null && burns === 0)) return false;
  const wear = (key: string, by: number): void => {
    const c = cells.get(key);
    if (c !== undefined) c.hold = Math.max(0, c.hold - by);
  };
  if (riposte !== null) for (const { key, strike } of [...struck.front, ...struck.deep]) wear(key, strike * riposte.strike * 60 * at.length);
  if (burns > 0) for (const died of at) for (const key of neighbours(shell, died)) wear(key, burns * (cells.get(key)?.full ?? 0));
  return true;
}
