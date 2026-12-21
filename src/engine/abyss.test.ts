import { describe, expect, it } from 'vitest';
import { advance, advanceTo, goal, returnReport, grimoireEntries, heartOf, initialState, layOut, ladderReadout, levelPrice, mapCells, depthOf, NO_STRENGTH, shellById, TUNING, type GameState, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { climbedTo, fallAndSwarm } from './climb.test-helper';
import { builtUp, crafted } from './ground.test-helper';
import { D } from './num';
import { fullShellHold } from './map';

const MIN = 60_000;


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
      expect(goal(b)).toBe(`Take ${shellById(to).name}'s heart`);
      expect(ladderReadout(b).map((l) => l.name)).toContain(shellById(to).name);
      expect(grimoireEntries(b).map((e) => e.concept)).toContain(shellById(to).name);
      expect(grimoireEntries(climbedTo(from)).map((e) => e.concept)).not.toContain(shellById(to).name);
    }
    // Thaumiel is the last named shell: after her fall the ladder goes on, to Shell 11 (numbered.test.ts).
    expect(fallAndSwarm(climbedTo('thaumiel')).ladder.shell).toBe('shell-11');
  });

  it('reads her name in the return report’s fall and distance lines', () => {
    const s = acted(advanceTo(climbedTo('choronzon'), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    const fell = acted(advanceTo(s, 2 * MIN), { type: 'endFocus', at: 2 * MIN });
    expect(returnReport(fell)[0]).toEqual({ kind: 'falls', name: 'Choronzon falls', value: '1 min in', detail: null });
    // Thaumiel with the hive holding to depth 49, built up, and depth 50 struck down to a hold of 0.01: the front reaches toward her heart (depth 53) within the session.
    const thaumiel = shellById('thaumiel');
    const near = crafted(Object.fromEntries(mapCells(thaumiel).filter(({ key }) => depthOf(thaumiel, key) <= 50).map(({ key }) => [key, depthOf(thaumiel, key) < 50 ? { side: 'hive' as const, yield: 1 } : { hold: D(0.01) }])), 400, 'thaumiel');
    // Her husks held off for the session (#344): the crafted cells stand bare, and a husk would take back the cell nearest her heart.
    const start = acted(advanceTo({ ...builtUp(near), husks: { next: 3600, flying: [], demons: {} } }, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    const played = acted(advanceTo(start, 20 * MIN), { type: 'endFocus', at: 20 * MIN });
    expect(returnReport(played).find((l) => l.kind === 'heart')?.name).toBe('Thaumiel');
  });

  it('names each, with the sphere it is averse to', () => {
    expect((['choronzon', 'satariel', 'ghagiel', 'thaumiel'] as const).map((id) => `${shellById(id).name} · ${shellById(id).averse}`)).toEqual([
      "Choronzon · Da'ath",
      'Satariel · Binah',
      'Ghagiel · Chokmah',
      'Thaumiel · Kether',
    ]);
  });

  it('pays Choronzon’s first bounty × abyss.bounty her place’s, and a second × bounty.repeat of that', () => {
    expect(TUNING.abyss.bounty).toBe(3);
    // Place 7: 10 × 1.8^7 = 612.2, × 3 = 1836.6, rounded.
    const first = advance(climbedTo('choronzon'), 1, 'breather');
    expect(first.ladder.defeats.at(-1)!.shell).toBe('choronzon');
    expect(jelly(first)).toBe(1837);
    const s = climbedTo('choronzon');
    const again = { ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell: 'choronzon' as const, vows: {}, credited: 0 }] } };
    // 1836.6 × 0.25 = 459.15, rounded.
    expect(jelly(advance(again, 1, 'breather'))).toBe(459);
    // Satariel's is her place's alone: 10 × 1.8^8 = 1101.996…, rounded.
    expect(jelly(advance(climbedTo('satariel'), 1, 'breather'))).toBe(1102);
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
    // Holds × her place's entries in ladder.holds and ladder.growth (#308), Choronzon's × abyss.holds besides.
    const entry = (place: number) => TUNING.holds.shell * TUNING.ladder.holds[place + 1]! * TUNING.ladder.growth[place + 1]!;
    expect(TUNING.abyss.holds).toBe(1.3);
    expect(base('ghagsheblah')).toBeCloseTo(entry(6), 6);
    expect(base('choronzon')).toBeCloseTo(entry(7) * 1.3, 6);
    expect(base('satariel')).toBeCloseTo(entry(8), 6);
    expect(base('thaumiel')).toBeCloseTo(entry(10), 6);
    // The Ladder rule: each harder than the last, Choronzon hardest of all.
    expect(base('satariel')).toBeGreaterThan(base('ghagsheblah'));
    expect(base('ghagiel')).toBeGreaterThan(base('satariel'));
    expect(base('thaumiel')).toBeGreaterThan(base('ghagiel'));
    expect(base('choronzon')).toBeGreaterThan(base('thaumiel'));
    // Prices × 1.35 a place (#352): a kind's first level Lilith's 88 × 1.35^10.
    const thaumiel = shellById('thaumiel');
    expect(levelPrice(thaumiel, NO_STRENGTH, 'brood')).toBe(1_769);
    expect(levelPrice(thaumiel, NO_STRENGTH, 'stingers')).toBe(1_769);
    expect(heartOf(thaumiel)).toBe('-12,11');
  });

  it('begins a new game on each', () => {
    for (const id of ['choronzon', 'thaumiel'] as const) expect(Object.keys(initialState(5, id).map.cells)).toHaveLength(shellById(id).formation.cells.length);
  });
});
