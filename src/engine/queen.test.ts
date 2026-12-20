import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, bees, grimoireEntries, initialState, permits, queenReadout, type GameState, type QueenPower } from './engine';
import { acted } from './cadence.test-helper';
import { lastCell } from './ground.test-helper';
import { D } from './num';

const MIN = 60_000;
const AT = 15 * MIN;

/** `start` fallen in the first second of a 15-minute untimed session, the hive swarming by itself to the shell above, its report dismissed. */
const fellFrom = (start: GameState): GameState => {
  const s = acted(advanceTo(start, 0), { type: 'beginFocus', habit: null, minutes: null, at: 0 });
  return acted(advanceTo(s, AT), { type: 'endFocus', at: AT }, { type: 'dismiss', at: AT });
};

/** Lilith fallen that way: the first tending on Gamaliel, with her bounty of 10 jelly. */
const tended = (): GameState => fellFrom(lastCell());

/** Propylaia fallen the same way: the first tending on Lilith, with her first bounty of 6 jelly. */
const firstTended = (): GameState => fellFrom(lastCell('propylaia'));

/** `tended()` with `jelly` royal jelly: a store many defeats would bring, which no cheap play reaches. */
const withJelly = (jelly: number): GameState => ({ ...tended(), jelly: D(jelly) });

/** `s` swarmed by hand to the shell scouted: a fresh Gamaliel from `tended()`. */
const swarmed = (s: GameState): GameState => acted(s, { type: 'swarm', at: AT });

describe('buying a Queen power (spec 06, Between shells)', () => {
  it('spends the price in jelly and raises the power one level', () => {
    const b = tended();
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
    // 10: Fecund's first level (5), not its second (10).
    const once = acted(tended(), { type: 'buyPower', power: 'fecund', at: AT });
    expect(permits(once, { type: 'buyPower', power: 'fecund' })).toEqual({ refused: true });
    expect(apply(once, { type: 'buyPower', power: 'fecund', at: AT })).toBe(once);
  });

  it('offers Temenos at its own price, 20, and only one level of it', () => {
    const rich = withJelly(1000);
    const bought = acted(rich, { type: 'buyPower', power: 'temenos', at: AT });
    expect(bought.queen.temenos).toBe(1);
    expect(rich.jelly.toNumber() - bought.jelly.toNumber()).toBe(20);
    expect(permits(bought, { type: 'buyPower', power: 'temenos' })).toEqual({ refused: true });
    expect(apply(bought, { type: 'buyPower', power: 'temenos', at: AT })).toBe(bought);
  });

  it('is offered in any tending, mid-attempt included, and waits in focus', () => {
    const rich = withJelly(1000);
    expect(permits(rich, { type: 'buyPower', power: 'fecund' })).toBe(true);
    const focus = acted(rich, { type: 'beginFocus', habit: null, minutes: null, at: AT });
    expect(permits(focus, { type: 'buyPower', power: 'fecund' })).toEqual({ waits: 'focus' });
  });

  it('starts every game with no powers', () => {
    expect(initialState().queen).toEqual({ fecund: 0, viaticum: 0, quickening: 0, temenos: 0 });
  });
});

/** `withJelly(1000)` with each power in `powers` bought once, then swarmed by hand: the first frame of the next attempt, on a fresh Gamaliel. */
const leftWith = (...powers: QueenPower[]): GameState => swarmed(acted(withJelly(1000), ...powers.map((power) => ({ type: 'buyPower' as const, power, at: AT }))));

describe('the threshold’s powers (spec 06, Redeemed spheres, The threshold’s powers)', () => {
  it('offers Fecund, Viaticum and Quickening in the first tending after a fall, each first level at 5 jelly, and Propylaia’s bounty buys exactly one', () => {
    const b = firstTended();
    expect(queenReadout(b).map((r) => [r.power, r.price, r.affordable])).toEqual([
      ['fecund', 5, true],
      ['viaticum', 5, true],
      ['quickening', 5, true],
      ['temenos', 20, false],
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
});

describe('the next attempt with Queen powers (spec 06, Between shells)', () => {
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

  it('hatches ×1.25 a level of Quickening at once, mid-attempt, from the first minute played', () => {
    const now = (s: GameState) => {
      const focus = acted(s, { type: 'beginFocus', habit: null, minutes: null, at: AT });
      return advance(focus, 60, 'focus').hive.brood - s.hive.brood;
    };
    const rich = withJelly(1000);
    expect(now(acted(rich, { type: 'buyPower', power: 'quickening', at: AT })) / now(rich)).toBeCloseTo(1.25, 9);
  });

  it('keeps Quickening’s ×1.25 into the next attempt', () => {
    const hatched = (s: GameState) => {
      const focus = acted(s, { type: 'beginFocus', habit: null, minutes: null, at: AT });
      return advance(focus, 60, 'focus').hive.brood - s.hive.brood;
    };
    expect(hatched(leftWith('quickening')) / hatched(leftWith())).toBeCloseTo(1.25, 9);
  });

  it('keeps the powers through the swarm and into the attempt after', () => {
    const left = leftWith('fecund', 'viaticum');
    const next = swarmed(left);
    expect(next.queen).toEqual(left.queen);
    expect(bees(next).total).toBe(18);
    expect(next.honey.toNumber()).toBe(660);
  });
});

describe('the Queen powers’ readout (spec 06, Pure readouts)', () => {
  it('reads each power’s level, effect, when it acts, before and after, price, and whether the jelly covers it', () => {
    // 10 jelly: each first level (5) affordable, Temenos (20) not.
    const rows = queenReadout(tended());
    expect(rows.map(({ power, name, level, effect, when, price, affordable }) => ({ power, name, level, effect, when, price, affordable }))).toEqual([
      { power: 'fecund', name: 'Fecund', level: 0, effect: 'starting brood ×1.5', when: 'from the next attempt', price: 5, affordable: true },
      { power: 'viaticum', name: 'Viaticum', level: 0, effect: '+500 honey to start', when: 'from the next attempt', price: 5, affordable: true },
      { power: 'quickening', name: 'Quickening', level: 0, effect: 'hatching ×1.25', when: null, price: 5, affordable: true },
      { power: 'temenos', name: 'Temenos', level: 0, effect: 'the kit at level 2', when: 'from the next attempt', price: 20, affordable: false },
    ]);
    // Viaticum's before and after: the test below; Temenos's: kit.test.ts.
    expect(rows.filter((r) => r.power === 'fecund' || r.power === 'quickening').map((r) => [r.before, r.after])).toEqual([
      [12, 18],
      // Hatching 1/300 bees/s on the first frame, whatever the ground: 12 an hour, × 1.25 = 15.
      [expect.closeTo(12, 9), expect.closeTo(15, 9)],
    ]);
  });

  it('reads as `after` what the attempt then starts with', () => {
    const b = withJelly(1000);
    const after = (power: QueenPower) => queenReadout(acted(b, { type: 'buyPower', power, at: AT })).find((r) => r.power === power)!.after;
    const left = (power: QueenPower) => swarmed(acted(b, { type: 'buyPower', power, at: AT }, { type: 'buyPower', power, at: AT }));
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
    const left = swarmed(acted(b, { type: 'buyPower', power: 'viaticum', at: AT }, { type: 'buyPower', power: 'viaticum', at: AT }));
    // One level held: 160 + 500 now, 160 + 2 × 500 with the next, as the attempt after two levels starts.
    expect(left.honey.toNumber()).toBe(1160);
    expect([row.before, row.after]).toEqual([660, 1160]);
  });
});

describe('the Grimoire’s Queen power (spec 06, Grimoire)', () => {
  it('appears at the first swarm, and stays', () => {
    const names = (s: GameState) => grimoireEntries(s).map((e) => e.concept);
    expect(names(fellFrom({ ...lastCell(), scout: 'none' }))).not.toContain('Queen power');
    expect(names(tended())).toContain('Queen power');
    expect(names(swarmed(tended()))).toContain('Queen power');
  });
});
