import { describe, expect, it } from 'vitest';
import { advance, advanceTo, apply, combOf, depositReadout, groundPlaces, honeyReadout, initialState, type GameState } from './engine';
import { broodOf, crafted } from './ground.test-helper';
import { onFront } from './laying.test-helper';
import { honeyRate } from './hive';
import { sub, toNumber } from './num';

/** Lilith with a ×8 at 2,0, two ×4 at 1,0 and 0,1, all held, and `brood` workers. */
const hive = (brood: number): GameState => advanceTo(crafted({ '1,0': { side: 'hive', yield: 4 }, '0,1': { side: 'hive', yield: 4 }, '2,0': { side: 'hive', yield: 8 } }, brood), 0);

describe('the panel’s honey (spec 09, Honey; #477)', () => {
  it('says what is made whole: kept and to wax together, against what the ground would make with every place taken', () => {
    const few = honeyReadout(hive(6));
    expect(few.kept + few.wax).toBeCloseTo(few.made, 9);
    expect(few.made).toBeCloseTo(toNumber(honeyRate(hive(6))), 9);
    expect(few.short).toBe(groundPlaces(hive(6)) - 6);
    expect(few.crowd).toBe(0);
    expect(few.ground).toBeGreaterThan(few.made);
    // A worker in every place makes just what the ground does; each one past that crowds and adds to it.
    const full = honeyReadout(hive(groundPlaces(hive(6))));
    expect(full.made).toBeCloseTo(full.ground, 9);
    const crowded = honeyReadout(hive(groundPlaces(hive(6)) + 10));
    expect(crowded.ground).toBeCloseTo(full.ground, 9);
    expect(crowded.crowd).toBe(10);
    expect(crowded.made).toBeGreaterThan(crowded.ground);
  });

  it('puts none to wax on Propylaia, whose heart sends no surges', () => {
    const r = honeyReadout(advanceTo(initialState(0), 0));
    expect(r.wax).toBe(0);
    expect(r.kept).toBe(r.made);
  });

  it('says what goes to wax as play spends it, second by second (spec 09, Push back)', () => {
    let s = onFront(6, 300);
    let said = 0;
    for (let i = 0; i < 600; i++) {
      const wax = honeyReadout(s).wax;
      const next = advance(s, 1, 'focus');
      expect(toNumber(sub(next.hive.tally.waxHoney, s.hive.tally.waxHoney))).toBeCloseTo(wax, 6);
      said += wax;
      s = next;
    }
    expect(said).toBeGreaterThan(0);
    expect(toNumber(s.hive.tally.waxHoney)).toBeCloseTo(said, 4);
  });
});

describe('the panel’s deposits (spec 09, Honey; #477)', () => {
  it('lists them a yield a row, the highest first, each nearest the Heart first', () => {
    const rows = depositReadout(hive(40));
    expect(rows.map((r) => [r.yield, r.deposits.map((d) => d.key)])).toEqual([
      [8, ['2,0']],
      [4, ['0,1', '1,0']],
    ]);
    expect(depositReadout(advanceTo(crafted({}, 40), 0))).toEqual([]);
  });

  it('promises the gain that raising the comb then makes, at once and with every place taken', () => {
    const s = hive(40);
    for (const { deposits } of depositReadout(s))
      for (const d of deposits) {
        const t = apply(s, { type: 'raiseComb', cell: d.key, at: 0 });
        expect(combOf(t, d.key)).toBe(d.comb + 1);
        expect(honeyReadout(t).made - honeyReadout(s).made).toBeCloseTo(d.gain, 9);
        expect(honeyReadout(t).ground - honeyReadout(s).ground).toBeCloseTo(d.full, 9);
      }
  });

  it('offers the comb that gains most next, and keeps the rows in place as combs rise', () => {
    const s = hive(120);
    const [, four] = depositReadout(s);
    expect(four!.best.gain).toBe(Math.max(...four!.deposits.map((d) => d.gain)));
    const t = apply(s, { type: 'raiseComb', cell: four!.best.key, at: 0 });
    const [, after] = depositReadout(t);
    expect(after!.deposits.map((d) => d.key)).toEqual(four!.deposits.map((d) => d.key));
    // The other ×4, still without a comb, gains more for its workers now.
    expect(after!.best.key).not.toBe(four!.best.key);
    // With too few workers for any, the one that asks fewest, and it says it may not be raised.
    const few = depositReadout({ ...s, hive: { ...s.hive, ...broodOf(3) } });
    expect(few.every((r) => !r.best.may)).toBe(true);
  });
});
