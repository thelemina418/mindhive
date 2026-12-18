import { describe, expect, it } from 'vitest';
import { advance, advanceTo, allowance, apply, bees, grimoireEntries, HEART, initialState, neighbours, permits, queenReadout, shellOf, type GameState, type QueenPower } from './engine';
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

  it('holds Temenos at one level only', () => {
    const once = acted(withJelly(1000), { type: 'buyPower', power: 'temenos', at: AT });
    expect(once.queen.temenos).toBe(1);
    expect(permits(once, { type: 'buyPower', power: 'temenos' })).toEqual({ refused: true });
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

  it('with Temenos, stands the first building placed on held ground at once, its honey paid and its points used, and only the first', () => {
    const plain = leftWith();
    expect(plain.temenos).toBe('none');
    const [a, b] = neighbours(shellOf(plain), HEART);
    expect(placed(plain, [['fort', a!]], AT).sites).toEqual({ [a!]: 'fort' });
    const founded = leftWith('temenos');
    expect(founded.temenos).toBe('unspent');
    expect(founded.buildings).toEqual({});
    const first = placed(founded, [['fort', a!], ['comb', b!]], AT);
    expect(first.buildings).toEqual({ [a!]: 'fort' });
    // Gamaliel's comb costs 150 × 1.75 = 262.5, more than the 160 she starts with: a site.
    expect(first.sites).toEqual({ [b!]: 'comb' });
    expect(first.honey.toNumber()).toBe(160);
    expect(first.temenos).toBe('spent');
    expect(allowance(first).used).toBe(2);
    expect(first.hive.deployed.fort).toBe(0);
  });

  it('with Temenos, spends no mark on the shell’s ground: the next placement on held ground still stands', () => {
    const founded = leftWith('temenos');
    const [a] = neighbours(shellOf(founded), HEART);
    const s = placed(founded, [['comb', '9,0'], ['comb', a!]], AT);
    expect(s.sites).toEqual({ '9,0': 'comb' });
    expect(s.buildings).toEqual({ [a!]: 'comb' });
    expect(s.temenos).toBe('spent');
  });

  it('keeps the powers through the swarm and into the attempt after', () => {
    const left = leftWith('fecund', 'temenos');
    const again = acted(left, { type: 'swarm', at: AT });
    expect(again.queen).toEqual(left.queen);
    const next = acted(again, { type: 'leaveBivouac', at: AT });
    expect(bees(next).total).toBe(18);
    expect(next.temenos).toBe('unspent');
  });
});

describe('the Queen powers’ readout (spec 06, Pure readouts)', () => {
  it('reads each power’s level, effect, before and after, price, and whether the jelly covers it', () => {
    // About 10 jelly: Fecund (5) and Viaticum (8) affordable, Quickening (12) and Temenos (20) not.
    const rows = queenReadout(bivouac());
    expect(rows.map(({ power, name, level, effect, price, affordable }) => ({ power, name, level, effect, price, affordable }))).toEqual([
      { power: 'fecund', name: 'Fecund', level: 0, effect: 'starting brood ×1.5', price: 5, affordable: true },
      { power: 'viaticum', name: 'Viaticum', level: 0, effect: '+500 honey to start', price: 8, affordable: true },
      { power: 'quickening', name: 'Quickening', level: 0, effect: 'hatching ×1.25', price: 12, affordable: false },
      { power: 'temenos', name: 'Temenos', level: 0, effect: 'first building placed, honey paid', price: 20, affordable: false },
    ]);
    // Viaticum's before and after: the test below.
    expect(rows.filter((r) => r.power !== 'viaticum').map((r) => [r.before, r.after])).toEqual([
      [12, 18],
      // Hatching 1/300 bees/s on the first frame, whatever the ground: 12 an hour, × 1.25 = 15.
      [expect.closeTo(12, 9), expect.closeTo(15, 9)],
      [0, 1],
    ]);
  });

  it('reads Temenos as held, with no price, once its one level is bought', () => {
    const t = queenReadout(acted(withJelly(100), { type: 'buyPower', power: 'temenos', at: AT })).find((r) => r.power === 'temenos')!;
    expect(t).toMatchObject({ level: 1, before: 1, after: 1, price: null, affordable: false });
  });

  it('reads as `after` what the attempt then starts with', () => {
    const b = withJelly(1000);
    const after = (power: QueenPower) => queenReadout(acted(b, { type: 'buyPower', power, at: AT })).find((r) => r.power === power)!.after;
    const left = (power: QueenPower) => acted(b, { type: 'buyPower', power, at: AT }, { type: 'buyPower', power: power === 'temenos' ? 'fecund' : power, at: AT }, { type: 'leaveBivouac', at: AT });
    // Two levels each (Temenos one): the readout after the first names the second's start.
    expect(bees(left('fecund')).total).toBe(after('fecund'));
    const quick = acted(left('quickening'), { type: 'beginFocus', habit: null, minutes: null, at: AT });
    expect(advance(quick, 3600, 'focus').hive.brood - quick.hive.brood).toBeCloseTo(after('quickening'), 9);
    expect(left('temenos').temenos === 'unspent' ? 1 : 0).toBe(after('temenos'));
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
