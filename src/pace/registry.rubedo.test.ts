import { describe, expect, it } from 'vitest';
import { MILESTONES } from './registry';
import { cellsWithin, generateHive, keyOf, ring, stageSize, type GameState } from '../engine/engine';
import { add, ZERO } from '../engine/num';
import { ABYSS_JELLY, ALL_UNSEALED, citrinitasState } from '../engine/abyss.test-helper';
import { openToRing4 } from './rubedo.test-helper';

const milestone = (id: string) => MILESTONES.find((m) => m.id === id)!;

/** `state` with the first Stone's first `stages` stages filled, by editing `stone`. */
const filled = (state: GameState, stages: number): GameState => ({
  ...state,
  stone: Array.from({ length: stages }, (_, i) => stageSize(0, i)).reduce(add, ZERO),
});

describe('the Rubedo milestones (#62)', () => {
  it('registers First Rubedo hive, Ring 5 reached, the four stages and The Stone is made after the Citrinitas ones, each with its hive', () => {
    const ids = MILESTONES.filter((m) => !m.recurs && !m.counted).map((m) => m.id);
    expect(ids.slice(ids.indexOf('abyss-crossed'))).toEqual([
      'abyss-crossed',
      'first-rubedo-hive',
      'ring-5-reached',
      'stone-black',
      'stone-white',
      'stone-yellow',
      'stone-red',
      'the-stone-is-made',
    ]);
    expect(['first-rubedo-hive', 'ring-5-reached', 'stone-black', 'stone-white', 'stone-yellow', 'stone-red', 'the-stone-is-made'].map((id) => [milestone(id).label, milestone(id).inHive])).toEqual([
      ['First Rubedo hive', true],
      ['Ring 5 reached', true],
      ['Stone · Black', true],
      ['Stone · White', true],
      ['Stone · Yellow', true],
      ['Stone · Red', true],
      ['The Stone is made', true],
    ]);
    expect(milestone('the-stone-is-made').target).toBe('~250h');
  });

  it('counts the later Stones, Stone 2 on, each recorded once with its hive', () => {
    const stones = MILESTONES.filter((m) => m.counted);
    expect(stones.map((m) => [m.id, m.label, m.counted!.from])).toEqual([['stone', 'Stone', 2]]);
    expect(stones[0]!.counted!.count({ ...openToRing4(), stonesMade: 5 })).toBe(5);
  });

  it('reaches First Rubedo hive in a hive founded in Rubedo, not in the hive the Abyss fell in', () => {
    expect(milestone('first-rubedo-hive').reached(openToRing4())).toBe(true);
    expect(milestone('first-rubedo-hive').reached({ ...citrinitasState(), abyssCrossed: true })).toBe(false);
  });

  it('reaches Ring 5 once a ring-5 qliphah borders an open cell other than the Supernals cell', () => {
    const s = openToRing4();
    expect(milestone('ring-5-reached').reached(s)).toBe(true);
    // Rings 1–3 open only, as generated beyond: ring 5 borders nothing open but the Supernals cell.
    const fresh = generateHive(s.seed, 4, ALL_UNSEALED, ABYSS_JELLY, true);
    const cells = { ...fresh.cells };
    for (const c of cellsWithin(3)) if (ring(c) > 0) cells[keyOf(c)] = { kind: 'open' };
    expect(milestone('ring-5-reached').reached({ ...s, hive: { ...fresh, cells } })).toBe(false);
  });

  it('reaches each stage once it is filled, and every stage and The Stone is made once a Stone is made', () => {
    const s = openToRing4();
    const stages = ['stone-black', 'stone-white', 'stone-yellow', 'stone-red'];
    // Black, White and Yellow once filled; a full Red is a Stone made (`fillStone`).
    for (const [i, id] of stages.entries()) {
      expect(milestone(id).reached(filled(s, i))).toBe(false);
      if (i < 3) expect(milestone(id).reached(filled(s, i + 1))).toBe(true);
    }
    expect(milestone('the-stone-is-made').reached(filled(s, 3))).toBe(false);
    const made = { ...s, stonesMade: 1 };
    for (const id of [...stages, 'the-stone-is-made']) expect(milestone(id).reached(made)).toBe(true);
  });
});
