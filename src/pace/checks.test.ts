import { describe, expect, it } from 'vitest';
import { allowanceFlags, buyingFlags, earlyMercuryFlags, paceFlags, tendingRecord, type TendingRecord } from './checks';
import { initialState } from '../engine/engine';
import { D } from '../engine/num';

/** A tending at `hours` with nothing else of note: allowance equal to open cells, nothing bought or unsealed. */
const tending = (hours: number, over: Partial<TendingRecord> = {}): TendingRecord => ({
  hours,
  openCells: 4,
  glyphAllowance: 4,
  levelsBought: 0,
  unsealed: 0,
  ...over,
});

describe('tendingRecord', () => {
  it('reads the credited hours, open cells, glyph allowance, sign levels bought and planets unsealed', () => {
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
    const after = { ...before, zodiac: { Leo: 4, Cancer: 1 }, honey: D(0) };
    // A and B and the two opened: 4 open cells. ☉ 1 + 1, ☽ 1 and ☿ 1: 4 glyphs. ♌ 2 → 4 and ♋ 0 → 1: 3 levels.
    expect(tendingRecord(before, after)).toEqual({ hours: 3, openCells: 4, glyphAllowance: 4, levelsBought: 3, unsealed: 1 });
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
    expect(buyingFlags([tending(2.5), tending(3.3, { levelsBought: 6 })])).toEqual(['6 sign levels bought in the tending at 3.3h']);
  });

  it('does not flag 5 levels, a tending by 2h, or the tending after a planet is unsealed', () => {
    const history = [
      tending(0.8, { levelsBought: 9 }),
      tending(2.5, { levelsBought: 5 }),
      tending(3.3, { levelsBought: 18, unsealed: 1 }),
      tending(4.2, { levelsBought: 2, unsealed: 1 }),
    ];
    expect(buyingFlags(history)).toEqual([]);
  });
});

describe('the early ☿ check', () => {
  const at = (hours: number) => [{ id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', hours }];

  it('flags ☿ unsealed before 3h for the searching player', () => {
    expect(earlyMercuryFlags(at(2.5), 'searching')).toEqual(['☿ unsealed at 2.5h, before 3h, by the searching player']);
  });

  it('does not flag ☿ at 3h or later, ☿ not reached, or the plain player', () => {
    expect(earlyMercuryFlags(at(3), 'searching')).toEqual([]);
    expect(earlyMercuryFlags([], 'searching')).toEqual([]);
    expect(earlyMercuryFlags(at(2.5), 'plain')).toEqual([]);
  });
});

describe('paceFlags', () => {
  it('gathers the allowance, buying and early ☿ checks for a report, in that order', () => {
    const report = {
      reached: [{ id: 'unseal-mercury', label: '☿ unsealed', target: '3–5h', hours: 2.5 }],
      tendings: [tending(2.5, { levelsBought: 7 }), tending(3.3, { glyphAllowance: 9 })],
    };
    expect(paceFlags(report, 'searching')).toEqual([
      'glyph allowance 9 against 4 open cells at 3.3h',
      '7 sign levels bought in the tending at 2.5h',
      '☿ unsealed at 2.5h, before 3h, by the searching player',
    ]);
  });
});
