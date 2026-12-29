/** What flies crosses gaps (spec 09, Made exact #621): the straight distance, who reads it, and the most a shell's ground holds. */
import { describe, expect, it } from 'vitest';
import { demonsOf, depthOf, distance, flight, fullShellHold, HEART, heartOf, initialState, mapCells, SHELLS, shellById, TUNING, type Cell, type Shell } from './engine';
import { flowersOn } from './pollen';
import { magicOn, NO_WORKS, shellFrom, thrownOn } from './work-rules';

const GAMALIEL = shellById('gamaliel');

/** Two cells of `shell` two apart in a straight line and farther along the ground: a gap lies between. */
function acrossGap(shell: Shell): [string, string] {
  const keys = mapCells(shell).map((p) => p.key).filter((k) => k !== HEART);
  for (const a of keys) for (const b of keys) if (flight(shell, a, b) === 2 && distance(shell, a, b) > 3) return [a, b];
  throw new Error('no gap');
}

/** `shell`'s cells, all of them the shell's but `held`. */
const only = (shell: Shell, held: string): Record<string, Cell> =>
  Object.fromEntries(Object.entries(initialState(5, shell.id).map.cells).map(([k, c]) => [k, { ...c, side: k === held ? 'hive' : 'shell' }]));

describe('flight', () => {
  it('is the straight distance, the same both ways, and never more than the way along the ground', () => {
    const [a, b] = acrossGap(GAMALIEL);
    expect(flight(GAMALIEL, a, b)).toBe(2);
    for (const shell of SHELLS) {
      const heart = heartOf(shell);
      for (const { key } of mapCells(shell)) {
        expect(flight(shell, key, heart), key).toBe(flight(shell, heart, key));
        expect(flight(shell, key, heart), key).toBeLessThanOrEqual(distance(shell, key, heart));
      }
    }
  });

  it('is how melissae, an Onager, an Obelisk and scouts reach the cell over the gap', () => {
    const [from, over] = acrossGap(GAMALIEL);
    const cells = only(GAMALIEL, from);
    expect(shellFrom(GAMALIEL, cells, [from], TUNING.magic.deep)).toContain(over);
    expect(thrownOn(GAMALIEL, cells, { ...NO_WORKS, onager: new Map([[from, 1]]) }).get(over)).toEqual([from]);
    expect(magicOn(GAMALIEL, { ...NO_WORKS, obelisk: new Map([[from, 1]]) }, over)).toBeCloseTo(TUNING.works.obelisk.gives, 9);
    expect(flowersOn(GAMALIEL, cells, new Map([[over, 1]]))).toEqual([{ key: over, holds: 1 }]);
  });
});

describe('the most a shell’s ground holds', () => {
  it('is its heart’s depth’s, however far a dead end runs past it', () => {
    let past = 0;
    for (const shell of SHELLS) {
      const heart = heartOf(shell);
      const most = fullShellHold(shell, heart).toNumber();
      for (const { key } of mapCells(shell)) {
        if (depthOf(shell, key) > depthOf(shell, heart)) past += 1;
        // A Malphas holds more than its ground does, by its own factor.
        if (demonsOf(shell)[key] !== 'malphas') expect(fullShellHold(shell, key).toNumber(), `${shell.id} ${key}`).toBeLessThanOrEqual(most);
      }
    }
    expect(past).toBeGreaterThan(0);
  });
});
