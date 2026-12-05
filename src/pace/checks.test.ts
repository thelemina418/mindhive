import { describe, expect, it } from 'vitest';
import { allowanceFlags, buyingFlags, CHECKS, earlyMercuryFlags, paceFlags, swarmIntervalFlags, worthwhileSwarmFlags } from './checks';
import { tendingRecord, type TendingRecord } from './tendings';
import { hiveRates, initialState } from '../engine/engine';
import { D } from '../engine/num';

/** A tending at `hours` with nothing else of note: allowance equal to open cells, nothing bought or unsealed. */
const tending = (hours: number, over: Partial<TendingRecord> = {}): TendingRecord => ({
  hours,
  openCells: 4,
  glyphAllowance: 4,
  levelsBought: 0,
  unsealedCount: 0,
  swarms: 0,
  honeyRate: 0,
  ...over,
});

describe('tendingRecord', () => {
  it('reads the credited hours, open cells, glyph allowance, zodiac levels bought and planets unsealed', () => {
    const start = initialState();
    // Two cells opened (as if conquered), ☉ at level 1 (1 + 1 glyphs) and ☽ 1; ☿ unsealed, adding a ☿ glyph.
    const before = {
      ...start,
      credited: 3 * 3600,
      planetTime: { Sun: 3000 },
      unsealed: ['Mercury' as const],
      zodiac: { Leo: 2 },
      hive: { ...start.hive, cells: { ...start.hive.cells, '0,1': { kind: 'open' as const }, '1,-1': { kind: 'open' as const } } },
    };
    const after = { ...before, zodiac: { Leo: 4, Cancer: 1 }, elements: { Raw: 2 }, honey: D(0), queen: { multiplier: 2 } };
    // A and B and the two opened: 4 open cells. ☉ 1 + 1, ☽ 1 and ☿ 1: 4 glyphs. ♌ 2 → 4, ♋ 0 → 1 and raw 0 → 2: 5 levels.
    // The layout makes the after state's honey/s in focus, Queen multiplier included.
    expect(tendingRecord(before, after)).toEqual({ hours: 3, openCells: 4, glyphAllowance: 4, levelsBought: 5, unsealedCount: 1, swarms: 0, honeyRate: hiveRates(after).honey.toNumber() });
  });
});

describe('the allowance check', () => {
  it('flags a tending through 10h where glyph allowance and open cells are more than 3 apart', () => {
    expect(allowanceFlags([tending(5, { glyphAllowance: 8, openCells: 4 })])).toEqual([
      'glyph allowance 8 against 4 open cells at 5.0h',
    ]);
    expect(allowanceFlags([tending(5, { glyphAllowance: 4, openCells: 9 })])).toEqual([
      'glyph allowance 4 against 9 open cells at 5.0h',
    ]);
  });

  it('does not flag allowance within 3 of open cells, or a tending after 10h', () => {
    expect(allowanceFlags([tending(5, { glyphAllowance: 7, openCells: 4 }), tending(10.8, { glyphAllowance: 12, openCells: 17 })])).toEqual([]);
  });
});

describe('the buying check', () => {
  it('flags a tending after 2h that buys more than 5 sign levels', () => {
    expect(buyingFlags([tending(2.5), tending(3.3, { levelsBought: 6 })])).toEqual(['6 zodiac levels bought in the tending at 3.3h']);
  });

  it('does not flag 5 levels, a tending by 2h, or the tending after a planet is unsealed', () => {
    const history = [
      tending(0.8, { levelsBought: 9 }),
      tending(2.5, { levelsBought: 5 }),
      tending(3.3, { levelsBought: 18, unsealedCount: 1 }),
      tending(4.2, { levelsBought: 2, unsealedCount: 1 }),
    ];
    expect(buyingFlags(history)).toEqual([]);
  });
});

describe('the early ☿ check', () => {
  const at = (hours: number) => [{ id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', hours }];

  it('flags ☿ unsealed before 3h', () => {
    expect(earlyMercuryFlags(at(2.5))).toEqual(['☿ unsealed at 2.5h, before 3h']);
  });

  it('does not flag ☿ at 3h or later, or ☿ not reached', () => {
    expect(earlyMercuryFlags(at(3))).toEqual([]);
    expect(earlyMercuryFlags([])).toEqual([]);
  });
});

describe('the swarm interval check', () => {
  /** Tendings each 0.5h apart from 9h, with the swarm count rising at the hours given. */
  const swarmingAt = (...hours: number[]) =>
    Array.from({ length: 80 }, (_, i) => 9 + i / 2).map((h) => tending(h, { swarms: hours.filter((s) => s <= h).length }));

  it('flags a gap between swarms, after the first, shorter than 4h or longer than 8h', () => {
    expect(swarmIntervalFlags(swarmingAt(10, 12.5, 21, 25))).toEqual([
      'swarm 2 at 12.5h, 2.5h after swarm 1, outside 4–8h',
      'swarm 3 at 21.0h, 8.5h after swarm 2, outside 4–8h',
    ]);
  });

  it('does not flag gaps of 4h to 8h, the first swarm’s hour, or a run with one swarm or none', () => {
    expect(swarmIntervalFlags(swarmingAt(10, 14, 22))).toEqual([]);
    expect(swarmIntervalFlags(swarmingAt(30))).toEqual([]);
    expect(swarmIntervalFlags(swarmingAt())).toEqual([]);
  });
});

describe('paceFlags', () => {
  const report = {
    reached: [{ id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', hours: 2.5 }],
    tendings: [tending(2.5, { levelsBought: 7 }), tending(3.3, { glyphAllowance: 9 })],
  };

  it('gathers the checks the caller names for a report, in the order named', () => {
    expect(paceFlags(report, [CHECKS.allowance, CHECKS.buying, CHECKS.earlyMercury])).toEqual([
      'glyph allowance 9 against 4 open cells at 3.3h',
      '7 zodiac levels bought in the tending at 2.5h',
      '☿ unsealed at 2.5h, before 3h',
    ]);
    expect(paceFlags(report, [CHECKS.earlyMercury, CHECKS.allowance])).toEqual([
      '☿ unsealed at 2.5h, before 3h',
      'glyph allowance 9 against 4 open cells at 3.3h',
    ]);
  });

  it('leaves out a check the caller does not name', () => {
    expect(paceFlags(report, [CHECKS.allowance, CHECKS.buying])).not.toContain('☿ unsealed at 2.5h, before 3h');
  });
});

describe('the worthwhile swarm check', () => {
  /** A first hive peaking at 10 honey/s and swarming at 10h, then the second hive's tendings. */
  const run = (...second: TendingRecord[]) => [
    tending(4, { honeyRate: 6 }),
    tending(8, { honeyRate: 10 }),
    tending(9, { honeyRate: 9 }),
    tending(10, { honeyRate: 1, swarms: 1 }),
    ...second,
  ];

  it('passes when the second hive reaches the first hive’s peak within half the first hive’s time', () => {
    expect(worthwhileSwarmFlags(run(tending(12, { honeyRate: 5, swarms: 1 }), tending(15, { honeyRate: 10, swarms: 1 })))).toEqual([]);
  });

  it('flags a second hive that takes more than half the first hive’s time to reach its peak', () => {
    expect(worthwhileSwarmFlags(run(tending(15.5, { honeyRate: 10, swarms: 1 })))).toEqual([
      'second hive reached the first hive’s peak 10 honey/s 5.5h after the first swarm, more than half the first hive’s 10.0h',
    ]);
  });

  it('flags a second hive that never reaches the first hive’s peak, a third hive’s rate not counted', () => {
    expect(worthwhileSwarmFlags(run(tending(12, { honeyRate: 9, swarms: 1 }), tending(13, { honeyRate: 50, swarms: 2 })))).toEqual([
      'second hive never reached the first hive’s peak 10 honey/s',
    ]);
  });

  it('says nothing before the first swarm', () => {
    expect(worthwhileSwarmFlags([tending(4, { honeyRate: 6 })])).toEqual([]);
  });

  it('is one of the named checks', () => {
    expect(CHECKS.worthwhileSwarm({ reached: [], tendings: run() })).toEqual(['second hive never reached the first hive’s peak 10 honey/s']);
  });
});
