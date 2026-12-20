import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, bees, grimoireEntries, HEART, initialState, neighbours, permits, queenReadout, shellOf, type GameState, type QueenPower } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';
import { placed } from './saved.test-helper';
import { D } from './num';

const MIN = 60_000;
const AT = 15 * MIN;

/** Lilith fallen in the first second of a 15-minute untimed session, its report dismissed, and the hive swarmed: the bivouac, with her bounty of 10 jelly and a little tribute. */
const bivouac = (): GameState => {
  const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
};

/** Propylaia fallen the same way: the first bivouac, with her first bounty of 6 jelly and a little tribute. */
const firstBivouac = (): GameState => {
  const s = acted(advanceTo(lastCell('propylaia'), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT }, { type: 'swarm', at: AT });
};

/** `bivouac()` with `jelly` royal jelly: a store many defeats would bring, which no cheap play reaches. */
const withJelly = (jelly: number): GameState => ({ ...bivouac(), jelly: D(jelly) });

describe('buying a Queen power (spec 06, The bivouac)', () => {
  it('spends the price in jelly and raises the power one level', () => {
    const b = bivouac();
    const bought = acted(b, { type: 'buyPower', power: 'fecund', at: AT });
    expect(bought.queen.fecund).toBe(1);
    expect(b.jelly.toNumber() - bought.jelly.toNumber()).toBeCloseTo(5, 9);
  });

  it('costs price × growth^level: Fecund 5, then 10, then 20', () => {
    const b = withJelly(35);
    const thrice = acted(b, { type: 'buyPower', power: 'fecund', at: AT }, { type: 'buyPower', power: 'fecund', at: AT }, { type: 'buyPower', power: 'fecund', at: AT });
    expect(thrice.queen.fecund).toBe(3);
    expect(thrice.jelly.toNumber()).toBe(0);
  });

  it('is refused when the jelly falls short of the price', () => {
    // 10 and a little tribute: Fecund's first level (5), not its second (10).
    const once = acted(bivouac(), { type: 'buyPower', power: 'fecund', at: AT });
    expect(permits(once, { type: 'buyPower', power: 'fecund' })).toEqual({ refused: true });
    expect(apply(once, { type: 'buyPower', power: 'fecund', at: AT })).toBe(once);
  });

  it('never offers Temenos, however much jelly: it has nothing to pay', () => {
    const rich = withJelly(1000);
    expect(permits(rich, { type: 'buyPower', power: 'temenos' })).toEqual({ refused: true });
    expect(apply(rich, { type: 'buyPower', power: 'temenos', at: AT })).toBe(rich);
  });

  it('is refused outside the bivouac, however much jelly', () => {
    const rich = { ...initialState(), jelly: D(1000) };
    expect(permits(rich, { type: 'buyPower', power: 'fecund' })).toEqual({ refused: true });
    const left = acted(withJelly(1000), { type: 'leaveBivouac', at: AT });
    expect(permits(left, { type: 'buyPower', power: 'fecund' })).toEqual({ refused: true });
  });

  it('starts every game with no powers', () => {
    expect(initialState().queen).toEqual({ fecund: 0, viaticum: 0, quickening: 0, temenos: 0 });
  });
});

/** `withJelly(1000)` with each power in `powers` bought once, then left: the first frame of the attempt on Gamaliel. */
const leftWith = (...powers: QueenPower[]): GameState =>
  acted(withJelly(1000), ...powers.map((power) => ({ type: 'buyPower' as const, power, at: AT })), { type: 'leaveBivouac', at: AT });

describe('the threshold’s powers (spec 06, Redeemed spheres, The threshold’s powers)', () => {
  it('offers Fecund, Viaticum and Quickening in the first bivouac, each first level at 5 jelly, and Propylaia’s bounty buys exactly one', () => {
    const b = firstBivouac();
    expect(queenReadout(b).map((r) => [r.power, r.price, r.affordable])).toEqual([
      ['fecund', 5, true],
      ['viaticum', 5, true],
      ['quickening', 5, true],
    ]);
    for (const power of ['fecund', 'viaticum', 'quickening'] as const) {
      const once = acted(b, { type: 'buyPower', power, at: AT });
      expect(queenReadout(once).some((r) => r.affordable)).toBe(false);
    }
  });

  it('keeps each power’s own price for its later levels: Fecund 10, Viaticum 16, Quickening 24', () => {
    const b = withJelly(1000);
    const second = (power: QueenPower) => queenReadout(acted(b, { type: 'buyPower', power, at: AT })).find((r) => r.power === power)!.price;
    expect([second('fecund'), second('viaticum'), second('quickening')]).toEqual([10, 16, 24]);
  });

  it('lets a save that holds Temenos keep it through leaving and the swarm, doing nothing and offered no more', () => {
    // A raw save's shape: no play can buy Temenos now.
    const held = { ...withJelly(1000), queen: { fecund: 0, viaticum: 0, quickening: 0, temenos: 1 } };
    const left = acted(held, { type: 'leaveBivouac', at: AT });
    const plain = acted(withJelly(1000), { type: 'leaveBivouac', at: AT });
    expect(left.queen.temenos).toBe(1);
    const [a] = neighbours(shellOf(left), HEART);
    expect(placed(left, [['lodge', a!]], AT).honey.eq(placed(plain, [['lodge', a!]], AT).honey)).toBe(true);
    expect(acted(left, { type: 'swarm', at: AT }).queen.temenos).toBe(1);
    expect(queenReadout(held).map((r) => r.power)).toEqual(['fecund', 'viaticum', 'quickening']);
  });
});

describe('leaving with Queen powers (spec 06, Leaving)', () => {
  it('starts the brood ×1.5 a level of Fecund: 18 bees on the first frame, 3 of them builders, not 12', () => {
    // 12 × 1.5 = 18, 12 × 1.5² = 27; the builders in proportion, 2 × 1.5 = 3.
    expect(bees(leftWith())).toMatchObject({ total: 12, builders: 2 });
    expect(bees(leftWith('fecund'))).toMatchObject({ total: 18, builders: 3 });
    expect(bees(leftWith('fecund', 'fecund')).total).toBe(27);
  });

  it('starts with 500 honey a level of Viaticum, beside the 160 every attempt starts with', () => {
    expect(leftWith().honey.toNumber()).toBe(160);
    // 160 + 2 × 500.
    expect(leftWith('viaticum', 'viaticum').honey.toNumber()).toBe(1160);
  });

  it('hatches ×1.25 a level of Quickening, from the first minute played', () => {
    const hatched = (s: GameState) => {
      const focus = acted(s, { type: 'beginFocus', habit: null, minutes: null, at: AT });
      return advance(focus, 60, 'focus').hive.brood - s.hive.brood;
    };
    expect(hatched(leftWith('quickening')) / hatched(leftWith())).toBeCloseTo(1.25, 9);
  });

  it('keeps the powers through the swarm and into the attempt after', () => {
    const left = leftWith('fecund', 'viaticum');
    const again = acted(left, { type: 'swarm', at: AT });
    expect(again.queen).toEqual(left.queen);
    const next = acted(again, { type: 'leaveBivouac', at: AT });
    expect(bees(next).total).toBe(18);
    expect(next.honey.toNumber()).toBe(660);
  });
});

describe('the Queen powers’ readout (spec 06, Pure readouts)', () => {
  it('reads each power’s level, effect, before and after, price, and whether the jelly covers it', () => {
    // About 10 jelly: each first level (5) affordable.
    const rows = queenReadout(bivouac());
    expect(rows.map(({ power, name, level, effect, price, affordable }) => ({ power, name, level, effect, price, affordable }))).toEqual([
      { power: 'fecund', name: 'Fecund', level: 0, effect: 'starting brood ×1.5', price: 5, affordable: true },
      { power: 'viaticum', name: 'Viaticum', level: 0, effect: '+500 honey to start', price: 5, affordable: true },
      { power: 'quickening', name: 'Quickening', level: 0, effect: 'hatching ×1.25', price: 5, affordable: true },
    ]);
    // Viaticum's before and after: the test below.
    expect(rows.filter((r) => r.power !== 'viaticum').map((r) => [r.before, r.after])).toEqual([
      [12, 18],
      // Hatching 1/300 bees/s on the first frame, whatever the ground: 12 an hour, × 1.25 = 15.
      [expect.closeTo(12, 9), expect.closeTo(15, 9)],
    ]);
  });

  it('reads as `after` what the attempt then starts with', () => {
    const b = withJelly(1000);
    const after = (power: QueenPower) => queenReadout(acted(b, { type: 'buyPower', power, at: AT })).find((r) => r.power === power)!.after;
    const left = (power: QueenPower) => acted(b, { type: 'buyPower', power, at: AT }, { type: 'buyPower', power, at: AT }, { type: 'leaveBivouac', at: AT });
    // Two levels each: the readout after the first names the second's start.
    expect(bees(left('fecund')).total).toBe(after('fecund'));
    const quick = acted(left('quickening'), { type: 'beginFocus', habit: null, minutes: null, at: AT });
    expect(advance(quick, 3600, 'focus').hive.brood - quick.hive.brood).toBeCloseTo(after('quickening'), 9);
  });
});

describe('the Viaticum readout (spec 06, Pure readouts)', () => {
  it('reads as `after` the honey the attempt then starts with, the 160 included', () => {
    const b = withJelly(1000);
    const row = queenReadout(acted(b, { type: 'buyPower', power: 'viaticum', at: AT })).find((r) => r.power === 'viaticum')!;
    const left = acted(b, { type: 'buyPower', power: 'viaticum', at: AT }, { type: 'buyPower', power: 'viaticum', at: AT }, { type: 'leaveBivouac', at: AT });
    // One level held: 160 + 500 now, 160 + 2 × 500 with the next, as the attempt after two levels starts.
    expect(left.honey.toNumber()).toBe(1160);
    expect([row.before, row.after]).toEqual([660, 1160]);
  });
});

describe('the Grimoire’s Queen power (spec 06, Grimoire)', () => {
  it('appears at the first bivouac, and stays', () => {
    const names = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    const s = acted(advanceTo(lastCell(), 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
    const fell = acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
    expect(names(fell)).not.toContain('Queen power');
    expect(names(bivouac())).toContain('Queen power');
    expect(names(acted(bivouac(), { type: 'leaveBivouac', at: AT }))).toContain('Queen power');
  });
});
