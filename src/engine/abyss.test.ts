import { describe, expect, it } from 'vitest';
import { advance, advanceTo, goal, returnReport, grimoireEntries, heartOf, initialState, layOut, ladderReadout, levelPrice, mapCells, depthOf, NO_STRENGTH, price, shellById, TUNING, type GameState, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { crafted, lastCell } from './ground.test-helper';
import { D } from './num';
import { fullShellHold } from './map';

const MIN = 60_000;
const AT = 15 * MIN;

/** `state`'s shell taken in a 15-minute untimed session, its report dismissed, and the hive swarmed at 15 minutes: the bivouac. */
const fallAndSwarm = (state: GameState): GameState => {
  const s = acted(advanceTo(state, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
};

/** `shell`'s last cell, with every shell below it already fallen once. */
const climbedTo = (shell: ShellId): GameState => {
  const s = lastCell(shell);
  const below = ['lilith', 'gamaliel', 'samael', 'aarab-zaraq', 'thagirion', 'golachab', 'ghagsheblah', 'choronzon', 'satariel', 'ghagiel', 'thaumiel'].slice(0, shellById(shell).place);
  return { ...s, ladder: { ...s.ladder, defeats: below.map((b) => ({ shell: b as ShellId, vows: [], credited: 0 })) } };
};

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
      expect(b.bivouac?.shell, from).toBe(to);
      expect(goal(b)).toBe(`Take ${shellById(to).name}'s heart`);
      expect(ladderReadout(b).map((l) => l.name)).toContain(shellById(to).name);
      expect(grimoireEntries(b).map((e) => e.concept)).toContain(shellById(to).name);
      expect(grimoireEntries(climbedTo(from)).map((e) => e.concept)).not.toContain(shellById(to).name);
    }
    // Thaumiel is the last named shell: after her fall the ladder goes on, to Shell 11 (numbered.test.ts).
    expect(fallAndSwarm(climbedTo('thaumiel')).bivouac?.shell).toBe('shell-11');
  });

  it('reads her name in the return report’s fall and distance lines', () => {
    const s = acted(advanceTo(climbedTo('choronzon'), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    const fell = acted(advanceTo(s, 2 * MIN), { type: 'endFocus', at: 2 * MIN });
    expect(returnReport(fell)[0]).toEqual({ kind: 'falls', name: 'Choronzon falls', value: '1 min in', detail: null });
    // Thaumiel with the hive holding to depth 29 and depth 30 struck down to a hold of 1: the front reaches toward her heart within the session.
    const thaumiel = shellById('thaumiel');
    const near = crafted(Object.fromEntries(mapCells(thaumiel).filter(({ key }) => depthOf(key) <= 30).map(({ key }) => [key, depthOf(key) < 30 ? { side: 'hive' as const, yield: 1 } : { hold: D(1) }])), 400, 'thaumiel');
    const start = acted(advanceTo(near, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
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
    const again = { ...s, ladder: { ...s.ladder, defeats: [...s.ladder.defeats, { shell: 'choronzon' as const, vows: [], credited: 0 }] } };
    // 1836.6 × 0.25 = 459.15, rounded.
    expect(jelly(advance(again, 1, 'breather'))).toBe(459);
    // Satariel's is her place's alone: 10 × 1.8^8 = 1101.996…, rounded.
    expect(jelly(advance(climbedTo('satariel'), 1, 'breather'))).toBe(1102);
  });

  it('lays each out on its starting grid, holding and pricing at its place', () => {
    const grids = (['choronzon', 'satariel', 'ghagiel', 'thaumiel'] as const).map((id) => {
      const s = shellById(id);
      return [s.place, s.columns, s.rows, Object.keys(layOut(1, s).cells).length];
    });
    expect(grids).toEqual([
      [7, 41, 23, 41 * 23],
      [8, 33, 21, 33 * 21],
      [9, 35, 21, 35 * 21],
      [10, 39, 21, 39 * 21],
    ]);
    const at = '2,1';
    const base = (id: ShellId) => fullShellHold(shellById(id), at).toNumber();
    // Holds × ladder.holds a place, Choronzon's × abyss.holds besides.
    expect(TUNING.abyss.holds).toBe(1.5);
    expect(base('choronzon') / base('ghagsheblah')).toBeCloseTo(1.1 * 1.5, 9);
    expect(base('satariel') / base('ghagsheblah')).toBeCloseTo(1.1 ** 2, 9);
    expect(base('thaumiel') / base('satariel')).toBeCloseTo(1.1 ** 2, 9);
    // Prices × 1.75 a place: a comb 150 × 1.75^10, the first stingers level 10 000 × 1.75^10.
    const thaumiel = shellById('thaumiel');
    expect(price(thaumiel, 'comb')).toBe(Math.round(150 * 1.75 ** 10));
    expect(levelPrice(thaumiel, NO_STRENGTH, 'stingers')).toBe(2_693_894);
    expect(heartOf(thaumiel)).toBe('38,0');
  });

  it('begins a new game on each', () => {
    for (const id of ['choronzon', 'thaumiel'] as const) expect(Object.keys(initialState(5, id).map.cells)).toHaveLength(shellById(id).columns * shellById(id).rows);
  });
});
