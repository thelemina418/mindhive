import { describe, expect, it } from 'vitest';
import { advance, advanceTo, fallen, front, fullShellHold, goal, returnReport, shellById, shellRecoveryOn, strikePlanOf, strikes, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { army, crafted, lastCell as lastCellOf, LILITH_HEART, staysOn } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;
const GHA = shellById('ghagsheblah');

/** `state` with its clock started, in a 25-minute focus session on no habit, begun at 0. */
const focused = (state: GameState): GameState => acted(advanceTo(state, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: 25, at: 0 });

/** Gha'agsheblah's last cell (`lastCell`): it falls in the first second struck. */
const lastCell = (): GameState => lastCellOf('ghagsheblah');

describe('a later shell in play (spec 06, Shells)', () => {
  it('recovers at the shell’s own holds, and is taken on its own front', () => {
    // The shell's cells hold far past what 4 soldiers to an edge beat (#341): one struck down by hand to 0.01 is taken outright.
    const s = advanceTo(army(crafted({}, 400, 'ghagsheblah'), 4), 0);
    const key = strikePlanOf(s).lead!;
    // Every cell of the shell's front recovers 0.25% of its own full hold.
    for (const k of front(s)) expect(shellRecoveryOn(s, k)).toBeCloseTo(0.0025 * fullShellHold(GHA, k).toNumber(), 9);
    const weak = { ...s, map: { ...s.map, cells: { ...s.map.cells, [key]: { ...s.map.cells[key]!, hold: D(0.01) } } } };
    expect(Object.keys(strikes(weak))).toEqual([key]);
    expect(advance(weak, 1, 'focus').map.cells[key]!.side).toBe('hive');
  });

  it('falls when its own heart is taken, and not at Lilith’s', () => {
    const s = staysOn(lastCell());
    // Lilith's heart's cell is a gap on Gha'agsheblah's formation: its fall reads its own heart alone.
    expect(s.map.cells[LILITH_HEART]).toBeUndefined();
    expect(fallen(s)).toBe(false);
    const after = advance(s, 1, 'focus');
    expect(fallen(after)).toBe(true);
    expect(after.hive.fellAt).toBe(1);
    // Nothing marked: the hive stays on the shell, fallen.
    const still = advance(after, 600, 'focus');
    expect(fallen(still)).toBe(true);
    expect(still.ladder.defeats).toEqual(after.ladder.defeats);
  });

  it('is named by the Goal', () => {
    const s = crafted({ '2,0': { side: 'hive', yield: 4 } }, 20, 'samael');
    // A deposit held, 2,0: the comb's line comes first.
    expect(goal(s)).toBe('Raise a comb on a deposit');
    expect(goal(acted(s, { type: 'raiseComb', cell: '2,0', at: 0 }))).toBe("Banish Samael");
    expect(goal(advance(staysOn(lastCell()), 1, 'focus'))).toBe('Swarm to Choronzon');
    expect(goal(advance(lastCell(), 1, 'focus'))).toBe("Banish Choronzon");
  });

  it('is named by the return report: its fall, and the cells to its heart', () => {
    const fell = acted(advanceTo(focused(lastCell()), 2 * MIN), { type: 'endFocus', at: 2 * MIN });
    expect(returnReport(fell)[0]).toEqual({ kind: 'falls', name: "Gha'agsheblah banished", value: '1 min in', detail: null });
    // Samael's heart is 20 cells from the Heart along the ground; the hive holds ground within 1 of the Heart. The shell's front
    // struck down by hand to 0.01 is taken in the first second, and the session ends before the shell's first surge.
    const samael = army(crafted({}, 400, 'samael'));
    const weak = Object.fromEntries(front(samael).map((k) => [k, { ...samael.map.cells[k]!, hold: D(0.01) }]));
    const ended = acted(advanceTo(focused({ ...samael, map: { ...samael.map, cells: { ...samael.map.cells, ...weak } } }), MIN), { type: 'endFocus', at: MIN });
    const line = returnReport(ended).find((l) => l.kind === 'heart');
    expect(line).toMatchObject({ name: 'Samael', detail: 'was 19' });
    expect(line?.value).toMatch(/^\d+ cells? to its heart$/);
  });
});
