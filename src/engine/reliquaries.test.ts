import { describe, expect, it } from 'vitest';
import { advance, depthOf, distance, elitesOf, heartOf, initialState, layOut, reliquariesOf, reliquaryAt, reliquaryCount, reliquaryHoney, reliquaryJelly, reliquaryLine, returnReport, shellById, type GameState, type ShellId } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';
import { D } from './num';

const LILITH = shellById('lilith');

/** The cells on a shortest way from the Heart to `shell`'s heart. */
const road = (id: ShellId): Set<string> => {
  const shell = shellById(id);
  const heart = heartOf(shell);
  return new Set(Object.keys(layOut(0, shell).cells).filter((k) => depthOf(shell, k) + distance(shell, k, heart) === depthOf(shell, heart)));
};

/** Lilith held to every cell but her first reliquary, struck down to a hold of 0.01, and her heart, at full hold: the reliquary is taken in the first second played, her heart not. */
const besideRelic = (): GameState => {
  const s = lastCell();
  const [relic] = reliquariesOf(LILITH, s.map);
  const heart = heartOf(LILITH);
  const cells = { ...s.map.cells, [relic!]: { ...s.map.cells[relic!]!, side: 'shell' as const, hold: D(0.01) }, [heart]: { ...s.map.cells[heart]!, hold: D(1e12) } };
  return { ...s, map: { ...s.map, cells } };
};

const played = (s: GameState): GameState => advance(acted(s, { type: 'beginFocus', habit: null, minutes: null, at: s.clock ?? 0 }), 1, 'focus');

describe('reliquaries (spec 06, Between shells)', () => {
  it('are none on Propylaia, two on Lilith and three on every shell from Gamaliel on', () => {
    expect(['propylaia', 'lilith', 'gamaliel', 'thaumiel', 'shell-40'].map((id) => reliquaryCount(shellById(id as ShellId)))).toEqual([0, 2, 3, 3, 3]);
    expect(reliquariesOf(shellById('propylaia'), initialState(5).map)).toEqual([]);
  });

  it('are laid out by her seed off the straight road, never on a deposit, an elite’s cell, her heart or beside the Heart, three cells apart', () => {
    for (const id of ['lilith', 'gamaliel', 'samael', 'choronzon'] as const) {
      const shell = shellById(id);
      for (const seed of [0, 1, 2, 3, 4, 5]) {
        const map = layOut(seed, shell);
        const relics = reliquariesOf(shell, map);
        expect(relics, `${id} ${seed}`).toHaveLength(reliquaryCount(shell));
        for (const k of relics) {
          expect(road(id).has(k)).toBe(false);
          expect(map.cells[k]!.yield).toBe(1);
          expect(elitesOf(shell)[k]).toBeUndefined();
          expect(k).not.toBe(heartOf(shell));
          expect(depthOf(shell, k)).toBeGreaterThan(1);
        }
        for (const a of relics) for (const b of relics) if (a !== b) expect(distance(shell, a, b)).toBeGreaterThanOrEqual(3);
        // The same seed lays them the same.
        expect(reliquariesOf(shell, layOut(seed, shell))).toEqual(relics);
      }
    }
    expect(reliquariesOf(LILITH, layOut(0, LILITH))).not.toEqual(reliquariesOf(LILITH, layOut(1, LILITH)));
  });

  it('pays royal jelly the first time any attempt takes one: 0.1 × her first bounty, at least 1, × the vows bound', () => {
    expect(reliquaryJelly(LILITH, {})).toBe(1);
    expect(reliquaryJelly(LILITH, { adamant: 1, ascesis: 1 })).toBe(2);
    const s = besideRelic();
    const [relic] = reliquariesOf(LILITH, s.map);
    expect(reliquaryLine(s, relic!)).toBe('Reliquary · 1 royal jelly');
    const took = played(s);
    expect(took.map.cells[relic!]!.side).toBe('hive');
    expect(took.jelly.toNumber()).toBe(1);
    expect(took.ladder.reliquaries).toEqual({ lilith: [0] });
    expect(reliquaryAt(took, relic!)).toEqual({ index: 0, ever: true, now: true });
    expect(reliquaryLine(took, relic!)).toBe('Reliquary · taken');
    expect(took.hive.tally.reliquaries).toBe(1);
  });

  it('pays a cache of honey on every attempt after, her level-3 raising honey, and no jelly', () => {
    const once = played(besideRelic());
    const again = { ...besideRelic(), ladder: once.ladder };
    const [relic] = reliquariesOf(LILITH, again.map);
    expect(reliquaryLine(again, relic!)).toMatch(/^Reliquary · .+ honey$/);
    const took = played(again);
    expect(took.jelly.toNumber()).toBe(0);
    expect(took.hive.tally.reliquaryHoney.toNumber()).toBe(reliquaryHoney(LILITH));
    expect(reliquaryHoney(LILITH)).toBeGreaterThan(0);
    expect(took.ladder.reliquaries).toEqual({ lilith: [0] });
  });

  it('pays once an attempt, lost and taken again', () => {
    const took = played(besideRelic());
    const [relic] = reliquariesOf(LILITH, took.map);
    const lost = { ...took, map: { ...took.map, cells: { ...took.map.cells, [relic!]: { ...took.map.cells[relic!]!, side: 'shell' as const, hold: D(0.01) } } } };
    const again = advance(lost, 1, 'focus');
    expect(again.map.cells[relic!]!.side).toBe('hive');
    expect(again.jelly.toNumber()).toBe(1);
    expect(again.hive.tally.reliquaries).toBe(1);
  });

  it('are told in the return report', () => {
    const took = acted(played(besideRelic()), { type: 'endFocus', at: 1000 });
    expect(returnReport(took)).toEqual(expect.arrayContaining([{ kind: 'reliquaries', name: 'Reliquaries', value: '1 taken', detail: '+1 royal jelly' }]));
  });
});
