import { describe, expect, it } from 'vitest';
import { advance, advanceTo, goal, returnReport, grimoireEntries, heartOf, initialState, layOut, ladderReadout, mapCells, depthOf, shellById, TUNING, type GameState, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { climbedTo, fallAndSwarm } from './climb.test-helper';
import { army, builtUp, crafted, oneMoreOnShell } from './ground.test-helper';
import { D } from './num';
import { fullShellHold } from './map';

const MIN = 60_000;

/** `climbedTo`, with a cell more that nothing takes: the fall pays its bounty and no completion. */
const left = (shell: ShellId): GameState => army(oneMoreOnShell(climbedTo(shell), D(1e12)));

const jelly = (s: GameState): number => s.jelly.toNumber();

describe('Choronzon and the supernal shells (spec 08)', () => {
  it('opens Choronzon on Gha’agsheblah’s first defeat, and each supernal shell on the one before', () => {
    const steps: [ShellId, ShellId][] = [
      ['ghagsheblah', 'choronzon'],
      ['choronzon', 'satariel'],
      ['satariel', 'ghagiel'],
      ['ghagiel', 'thaumiel'],
    ];
    for (const [from, to] of steps) {
      const b = fallAndSwarm(climbedTo(from));
      expect(b.ladder.shell, from).toBe(to);
      // The entry's id is the name the shell had first (#598), as its own id still is.
      const concept = `${to[0]!.toUpperCase()}${to.slice(1)}`;
      expect(goal(b)).toBe(`Banish ${shellById(to).name}`);
      expect(ladderReadout(b).map((l) => l.name)).toContain(shellById(to).name);
      expect(grimoireEntries(b).map((e) => e.concept)).toContain(concept);
      expect(grimoireEntries(climbedTo(from)).map((e) => e.concept)).not.toContain(concept);
    }
    // Thaumiel is the last named shell: after its fall the ladder goes on, to Shell 11 (numbered.test.ts).
    expect(fallAndSwarm(climbedTo('thaumiel')).ladder.shell).toBe('shell-11');
  });

  it('reads the shell’s name in the return report’s fall and distance lines', () => {
    const s = acted(advanceTo(climbedTo('choronzon'), 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    const fell = acted(advanceTo(s, 2 * MIN), { type: 'endFocus', at: 2 * MIN });
    expect(returnReport(fell)[0]).toEqual({ kind: 'falls', name: 'Nosema banished', value: '1 min in', detail: null });
    // Thaumiel with the hive holding to depth 49, built up, and depth 50 struck down to a hold of 0.01: the front reaches toward its heart (depth 53) within the session.
    const thaumiel = shellById('thaumiel');
    const near = crafted(Object.fromEntries(mapCells(thaumiel).filter(({ key }) => depthOf(thaumiel, key) <= 50).map(({ key }) => [key, depthOf(thaumiel, key) < 50 ? { side: 'hive' as const, yield: 1 } : { hold: D(0.01) }])), 400, 'thaumiel');
    // The shell's husks held off for the session (#344): the crafted cells stand bare, and a husk would take back the cell nearest its heart.
    const start = acted(advanceTo({ ...builtUp(army(near)), husks: { next: 3600, flying: [], demons: {} } }, 0), { type: 'beginFocus', planet: 'Sun', habit: null, minutes: null, at: 0 });
    const played = acted(advanceTo(start, 20 * MIN), { type: 'endFocus', at: 20 * MIN });
    expect(returnReport(played).find((l) => l.kind === 'heart')?.name).toBe('Vespa');
  });

  it('names each, with the enemy of bees it is', () => {
    expect((['choronzon', 'satariel', 'ghagiel', 'thaumiel'] as const).map((id) => `${shellById(id).name} · ${shellById(id).creature}`)).toEqual([
      "Nosema · the spore",
      'Varroa · the mite',
      'Ursus · the bear',
      'Vespa · the hornet',
    ]);
  });

  it('pays Choronzon’s first bounty × abyss.bounty its place’s, and a second × bounty.repeat of that', () => {
    expect(TUNING.abyss.bounty).toBe(3);
    // Place 7: 30 × 2^7 = 3,840, × 3 = 11,520.
    const first = advance(left('choronzon'), 1, 'breather');
    expect(first.ladder.defeats.at(-1)!.shell).toBe('choronzon');
    expect(jelly(first)).toBe(11520);
    const s = left('choronzon');
    const again = { ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell: 'choronzon' as const, vows: {}, credited: 0 }] } };
    // 11,520 × 0.25.
    expect(jelly(advance(again, 1, 'breather'))).toBe(2880);
    // Satariel's is its place's alone: 30 × 2^8.
    expect(jelly(advance(left('satariel'), 1, 'breather'))).toBe(7680);
  });

  it('lays each out on its formation, holding and pricing at its place', () => {
    const grids = (['choronzon', 'satariel', 'ghagiel', 'thaumiel'] as const).map((id) => {
      const s = shellById(id);
      return [s.place, s.formation.cells.length, Object.keys(layOut(1, s).cells).length];
    });
    expect(grids).toEqual([
      [7, 129, 129],
      [8, 145, 145],
      [9, 152, 152],
      [10, 149, 149],
    ]);
    // Beside the Heart, depth 1 on every formation.
    const at = '1,0';
    const base = (id: ShellId) => fullShellHold(shellById(id), at).toNumber();
    // Holds × the shell's place's entries in ladder.holds and ladder.growth (#308), Choronzon's × abyss.holds besides.
    const entry = (place: number) => TUNING.holds.shell * TUNING.ladder.holds[place + 1]! * TUNING.ladder.growth[place + 1]!;
    expect(TUNING.abyss.holds).toBe(1.3);
    expect(base('ghagsheblah') / entry(6)).toBeCloseTo(1, 9);
    expect(base('choronzon') / entry(7)).toBeCloseTo(1.3, 9);
    expect(base('satariel') / entry(8)).toBeCloseTo(1, 9);
    expect(base('thaumiel') / entry(10)).toBeCloseTo(1, 9);
    // Each harder than the last (stand-ins until #490, which sets Choronzon's against them).
    expect(base('satariel')).toBeGreaterThan(base('ghagsheblah'));
    expect(base('ghagiel')).toBeGreaterThan(base('satariel'));
    expect(base('thaumiel')).toBeGreaterThan(base('ghagiel'));
    expect(base('choronzon')).toBeGreaterThan(base('ghagsheblah'));
    expect(heartOf(shellById('thaumiel'))).toBe('-12,11');
  });

  it('begins a new game on each', () => {
    for (const id of ['choronzon', 'thaumiel'] as const) expect(Object.keys(initialState(5, id).map.cells)).toHaveLength(shellById(id).formation.cells.length);
  });
});
