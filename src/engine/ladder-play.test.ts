import { describe, expect, it } from 'vitest';
import { advance, advanceTo, fallen, front, fullShellHold, goal, heartOf, mapCells, returnReport, shellById, strikes, type Cell, type GameState } from './engine';
import { acted } from './cadence.test-helper';
import { crafted, LILITH_HEART } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;
const GHA = shellById('ghagsheblah');

/** `state` with its clock started, in a 25-minute focus session on no habit, begun at 0. */
const focused = (state: GameState): GameState => acted(advanceTo(state, 0), { type: 'beginFocus', habit: null, minutes: 25, at: 0 });

/** `state` with the soldiers' cap turned off, in tending at 0: every soldier the share gives strikes. */
const uncapped = (state: GameState): GameState => acted(advanceTo(state, 0), { type: 'setCapped', capped: false, at: 0 });

/** Gha'agsheblah (seed 5) with the hive holding every cell but her heart, struck down to a hold of 1: she falls in the first second struck. */
const lastCell = (): GameState => {
  const heart = heartOf(GHA);
  const cells: Record<string, Partial<Cell>> = Object.fromEntries(mapCells(GHA).map(({ key }) => [key, key === heart ? { hold: D(1) } : { side: 'hive', yield: 1 }]));
  return crafted(cells, 400, 'ghagsheblah');
};

describe('a later shell in play (spec 06, Shells)', () => {
  it('is struck by the soldiers on its own front, at its own holds', () => {
    // A new game's 4 soldiers never bring her holds down (#340); 400 bees with the cap off (160 soldiers) do.
    const s = uncapped(crafted({}, 400, 'ghagsheblah'));
    const struck = Object.keys(strikes(s));
    expect(struck.length).toBeGreaterThan(0);
    for (const key of struck) expect(front(s)).toContain(key);
    const later = advance(s, 60, 'focus');
    expect(struck.some((key) => later.map.cells[key]!.hold.toNumber() < fullShellHold(GHA, key).toNumber())).toBe(true);
  });

  it('falls when its own heart is taken, and not at Lilith’s', () => {
    const s = lastCell();
    // Lilith's heart's cell is a gap on Gha'agsheblah's formation: her fall reads her own heart alone.
    expect(s.map.cells[LILITH_HEART]).toBeUndefined();
    expect(fallen(s)).toBe(false);
    const after = advance(s, 1, 'focus');
    expect(fallen(after)).toBe(true);
    expect(after.hive.fellAt).toBe(1);
    // The simulation stops there.
    const still = advance(after, 600, 'focus');
    expect(still.map).toBe(after.map);
    expect(still.hive).toBe(after.hive);
  });

  it('is named by the Goal', () => {
    const s = crafted({ '2,0': { side: 'hive', yield: 4 } }, 20, 'samael');
    // A new game's 160 honey is short of a comb on Samael (150 × 1.75² ≈ 459): the comb's line waits for the buildings panel (#305).
    expect(goal(s)).toBe("Take Samael's heart");
    expect(goal({ ...s, honey: D(1e6) })).toBe('Place a comb on a deposit');
    expect(goal({ ...s, buildings: { '2,0': 'comb' } })).toBe("Take Samael's heart");
    expect(goal(advance(lastCell(), 1, 'focus'))).toBe('Swarm');
  });

  it('is named by the return report: its fall, and the cells to its heart', () => {
    const fell = acted(advanceTo(focused(lastCell()), 2 * MIN), { type: 'endFocus', at: 2 * MIN });
    expect(returnReport(fell)[0]).toEqual({ kind: 'falls', name: "Gha'agsheblah falls", value: '1 min in', detail: null });
    // Samael's heart is 20 cells from the Heart along the ground; the hive holds ground within 1 of the Heart. A new game stalls (#340);
    // 400 bees with the cap off (160 soldiers) take more in 50 minutes.
    const ended = acted(advanceTo(focused(uncapped(crafted({}, 400, 'samael'))), 50 * MIN), { type: 'endFocus', at: 50 * MIN });
    const line = returnReport(ended).find((l) => l.kind === 'heart');
    expect(line).toMatchObject({ name: 'Samael', detail: 'was 19' });
    expect(line?.value).toMatch(/^\d+ cells? to her heart$/);
  });
});
