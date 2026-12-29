import { describe, expect, it } from 'vitest';
import { advance, demonAt, demonsOf, fullShellHold, heartOf, neighbours, returnsTo, shellOf, TUNING, type GameState } from './engine';
import { crafted } from './ground.test-helper';
import { D } from './num';

/** Lilith under the vow at `vow`, with `held` the hive's and every other cell the shell's; the first demon that isn't its heart about to fall. */
function onDemon(vow: number, all: boolean): { readonly s: GameState; readonly key: string } {
  const s = { ...crafted({}), vow };
  const shell = shellOf(s);
  const key = Object.keys(demonsOf(shell)).find((k) => k !== heartOf(shell) && neighbours(shell, k).length === 6)!;
  const beside = neighbours(shell, key);
  const held = new Set(all ? beside : beside.slice(0, 1));
  const cells = Object.fromEntries(Object.entries(s.map.cells).map(([k, c]) => [k, held.has(k) ? { ...c, side: 'hive' as const, hold: D(100) } : k === key ? { ...c, side: 'shell' as const, hold: D(0) } : c]));
  return { s: { ...s, map: { ...s.map, cells } }, key };
}
const play = (s: GameState, seconds: number): GameState => advance(s, seconds, 'breather');

describe('demons that come back (spec 09, Made exact: one vow, level VI; #623)', () => {
  it('counts none below VI', () => {
    const { s, key } = onDemon(5, false);
    const fell = play(s, 1);
    expect(fell.map.cells[key]!.side).toBe('hive');
    expect(fell.hive.returning).toEqual({});
  });

  it('takes its cell back, at full hold, where the hive has not closed round it in time', () => {
    const { s, key } = onDemon(6, false);
    const fell = play(s, 1);
    // The second it fell in is counted.
    expect(returnsTo(shellOf(fell), fell, key)).toEqual({ left: TUNING.vows.returns - 1, kept: false });
    const near = { ...fell, wax: { ...fell.wax, [key]: 1e9 }, hive: { ...fell.hive, returning: { [key]: 2 } } };
    expect(play(near, 1).hive.returning).toEqual({ [key]: 1 });
    const back = play(near, 2);
    expect(back.map.cells[key]!.side).toBe('shell');
    expect(back.map.cells[key]!.hold.toNumber()).toBeCloseTo(fullShellHold(shellOf(back), key).toNumber(), 3);
    expect(demonAt(shellOf(back), back.map.cells, key)).not.toBeNull();
    expect([back.hive.returning, back.hive.cellsLost - near.hive.cellsLost]).toEqual([{}, 1]);
  });

  it('leaves it gone for good where the hive holds every cell beside it', () => {
    const { s, key } = onDemon(6, true);
    const fell = play(s, 1);
    expect(returnsTo(shellOf(fell), fell, key)).toMatchObject({ kept: true });
    const after = play({ ...fell, wax: Object.fromEntries(Object.keys(fell.map.cells).map((k) => [k, 1e9])), hive: { ...fell.hive, returning: { [key]: 1 } } }, 2);
    expect(after.map.cells[key]!.side).toBe('hive');
    expect(after.hive.returning).toEqual({});
  });
});
